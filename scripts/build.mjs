// Compila src/app.js e src/styles.css com esbuild para public/app.<hash>.{js,css},
// gera public/index.html, carimba versão e assets no public/sw.js e copia src/vendor/.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, unlinkSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { build } from "esbuild";

function loadFirebaseConfig() {
  const raw = process.env.FIREBASE_WEB_CONFIG && process.env.FIREBASE_WEB_CONFIG.trim();
  if (raw) {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") throw new Error("FIREBASE_WEB_CONFIG inválido");
    return parsed;
  }
  if (existsSync("firebase.config.local.json")) {
    return JSON.parse(readFileSync("firebase.config.local.json", "utf8"));
  }
  return null;
}

function copyDir(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const s = join(src, entry.name);
    const d = join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else copyFileSync(s, d);
  }
}

function cleanHashedAssets(dir) {
  if (!existsSync(dir)) return;
  for (const f of readdirSync(dir)) {
    if (/^app\.[a-f0-9]+\.(js|css)$/.test(f)) unlinkSync(join(dir, f));
  }
}

const fbCfg = loadFirebaseConfig();
const swTpl = readFileSync("src/sw.js", "utf8");
const htmlTpl = readFileSync("src/index.html", "utf8");

const jsResult = await build({
  entryPoints: ["src/app.js"],
  bundle: true,
  format: "esm",
  target: ["es2022"],
  minify: true,
  write: false,
  define: {
    __FIREBASE_CONFIG__: JSON.stringify(fbCfg)
  }
});

const cssResult = await build({
  entryPoints: ["src/styles.css"],
  bundle: true,
  minify: true,
  write: false
});

const jsBuf = jsResult.outputFiles[0].contents;
const cssBuf = cssResult.outputFiles[0].contents;
const jsHash = createHash("sha256").update(jsBuf).digest("hex").slice(0, 10);
const cssHash = createHash("sha256").update(cssBuf).digest("hex").slice(0, 10);
const jsFile = `app.${jsHash}.js`;
const cssFile = `app.${cssHash}.css`;

const html = htmlTpl
  .replace("<!-- APP_CSS -->", () => `<link rel="stylesheet" href="${cssFile}">`)
  .replace("<!-- APP_JS -->", () => `<script type="module" src="${jsFile}"></script>`);

const v = createHash("sha256")
  .update(html)
  .update(jsBuf)
  .update(cssBuf)
  .update(swTpl)
  .digest("hex")
  .slice(0, 10);

const sw = swTpl
  .replace("__VERSION__", v)
  .replace("__APP_JS__", jsFile)
  .replace("__APP_CSS__", cssFile);

mkdirSync("public", { recursive: true });
cleanHashedAssets("public");
copyDir("src/vendor", "public/vendor");
writeFileSync(join("public", jsFile), jsBuf);
writeFileSync(join("public", cssFile), cssBuf);
writeFileSync("public/index.html", html);
writeFileSync("public/sw.js", sw);
writeFileSync("public/version.json", JSON.stringify({ version: v, built: new Date().toISOString() }) + "\n");

const kb = n => (n / 1024).toFixed(1);
console.log(
  `build ok · versão ${v} · index.html ${kb(Buffer.byteLength(html))} KB · ` +
  `${jsFile} ${kb(jsBuf.byteLength)} KB · ${cssFile} ${kb(cssBuf.byteLength)} KB · ` +
  `firebase: ${fbCfg && fbCfg.projectId ? "configurado" : "local/offline"}`
);
