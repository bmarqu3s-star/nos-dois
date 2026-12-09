import { $, getTheme } from "./state.js";

/* ---------- ui-fx: micro-interações, 3D tilt/spotlight, number ticker e confete ---------- */
const FX_RM = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FX_FINE = () => window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

let _fxBound = false;
export function fxInitGlobal() {
  if (_fxBound) return;
  _fxBound = true;
  if (!FX_FINE()) return;
  let raf = 0, active = null;
  document.addEventListener("pointermove", e => {
    if (FX_RM()) return;
    const el = e.target.closest && e.target.closest(".card, .stat, .panel");
    if (active && active !== el) {
      active.classList.remove("fx-lit", "fx-tilt");
      active.style.transform = "";
      active = null;
    }
    if (!el) return;
    active = el;
    if (raf) return;
    const cx = e.clientX, cy = e.clientY;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!active) return;
      const r = active.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x = cx - r.left, y = cy - r.top;
      active.style.setProperty("--mx", x + "px");
      active.style.setProperty("--my", y + "px");
      active.classList.add("fx-lit");
      if (active.classList.contains("card")) {
        const rx = ((y / r.height) - 0.5) * -7;
        const ry = ((x / r.width) - 0.5) * 7;
        active.classList.add("fx-tilt");
        active.style.transform = `perspective(700px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
      }
    });
  }, { passive: true });

  document.addEventListener("pointerout", e => {
    if (!active) return;
    const rel = e.relatedTarget;
    if (!rel || !active.contains(rel)) {
      active.classList.remove("fx-lit", "fx-tilt");
      active.style.transform = "";
      active = null;
    }
  }, { passive: true });
}

export function fxNumberTicker(root) {
  if (!root || FX_RM()) return;
  const nodes = root.querySelectorAll("[data-count]");
  nodes.forEach(el => {
    const raw = el.dataset.count, dec = +(el.dataset.dec || 0), suffix = el.dataset.suf || "";
    const target = parseFloat(raw);
    if (!Number.isFinite(target) || target === 0) return;
    const dur = 460, t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const val = target * ease;
      el.textContent = (dec ? val.toFixed(dec).replace(".", ",") : Math.round(val)) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

export function fxAfterRender() {
  const v = $("#view");
  if (!v) return;
  if (!FX_RM()) {
    const items = v.querySelectorAll(".stats .stat, .panel, .theme-card");
    items.forEach((el, i) => {
      el.style.setProperty("--fx-d", Math.min(i * 35, 220) + "ms");
      el.classList.add("fx-in");
    });
  }
  fxNumberTicker(v);
}

export function fxStampBadge(el) {
  if (!el || FX_RM()) return;
  el.classList.remove("fx-stamp");
  void el.offsetWidth;
  el.classList.add("fx-stamp");
}

export function fxThemeTransition(fn) {
  if (FX_RM() || typeof document.startViewTransition !== "function") { fn(); return; }
  try { document.startViewTransition(() => fn()); } catch (e) { fn(); }
}

export function fxConfetti() {
  if (FX_RM()) return;
  let c = $("#fxConfetti");
  if (c) c.remove();
  c = document.createElement("canvas");
  c.id = "fxConfetti";
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  c.width = w * dpr; c.height = h * dpr;
  c.style.width = w + "px"; c.style.height = h + "px";
  document.body.appendChild(c);
  const ctx = c.getContext("2d");
  ctx.scale(dpr, dpr);
  const cur = getTheme();
  const pal = (cur && cur.sw && cur.sw.length) ? cur.sw : ["#E5A93C", "#C93B4B", "#8CE6C4", "#C9B6FF"];
  const pts = Array.from({ length: 42 }, () => {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
    const spd = 6 + Math.random() * 9;
    return {
      x: w * 0.5 + (Math.random() - 0.5) * 80,
      y: h * 0.48,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 2,
      sz: 5 + Math.random() * 5,
      rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 0.25,
      col: pal[Math.floor(Math.random() * pal.length)],
      a: 1
    };
  });
  let f = 0;
  const draw = () => {
    f++;
    ctx.clearRect(0, 0, w, h);
    let alive = false;
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.34; p.vx *= 0.99; p.rot += p.vr;
      if (f > 28) p.a = Math.max(0, p.a - 0.035);
      if (p.a > 0.02 && p.y < h + 20) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = p.a;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.col;
        ctx.fillRect(-p.sz / 2, -p.sz / 2, p.sz, p.sz * 0.65);
        ctx.restore();
      }
    }
    if (alive && f < 80) requestAnimationFrame(draw);
    else c.remove();
  };
  requestAnimationFrame(draw);
}
