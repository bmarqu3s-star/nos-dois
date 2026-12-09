# Arquitetura e Convenções

Referência objetiva da estrutura técnica, do modelo de dados e das regras de manutenção do **Nós Dois**.

---

## 1. Visão geral do build
- Sem framework de UI (Vanilla JS + CSS variables).
- Empacotamento via **`esbuild`** em `scripts/build.mjs`:
  - `src/app.js` → `public/app.<hash>.js` (ESM minificado + tree-shaking).
  - `src/styles.css` → `public/app.<hash>.css` (CSS minificado).
  - `src/index.html` → `public/index.html` (injeta `<link>`/`<script>` versionados).
  - `src/sw.js` → `public/sw.js` (carimba versão e nomes dos assets com hash no pré-cache).
  - `src/vendor/` → copiado para `public/vendor/` (`pdf.js` Apache-2.0 para leitura offline de PDFs).
- **Edite apenas em `src/`, `tests/`, `scripts/`, `docs/` e `firestore.rules`.** Tudo em `public/index.html`, `public/app.*`, `public/sw.js`, `public/version.json` e `public/vendor/` é artefato gerado por `npm run build` e ignorado no Git.

---

## 2. Estrutura de módulos (`src/`)

| Arquivo | Responsabilidade |
|---|---|
| `src/index.html` | Template HTML, pré-aplicação de tema via `localStorage` (evita flash no boot) e registro do Service Worker. |
| `src/styles.css` | Estilos base, layout responsivo (mobile shell + desktop sidebar), 6 temas e micro-interações. |
| `src/lib/pure.js` | Funções puras sem DOM (strings, datas, notas do casal, CSV, horários OSM, sync/merge, Haversine, `.ics`, retrospectiva). Coberto por `tests/pure.test.mjs`. |
| `src/modules/state.js` | Estado global `S`, estado de interface `ui`, IndexedDB (`kv` e `img`), cache LRU de `Blob`/ObjectURL, definição dos 6 temas (`THEMES`) e registro `hooks` para desacoplar ciclos de importação. |
| `src/modules/sync.js` | Sincronização offline-first do casal via Google Auth + Firestore (plano Spark), com `dirtyIds`, assinaturas `sig`/`isig`, tombstones (`del: true`) e upload de anexos em chunks. |
| `src/modules/osm.js` | Agrupamento de restaurantes por lugar (`places()`), busca pontual no OpenStreetMap (Overpass/Nominatim) e pipeline automático de fotos públicas (OSM/Wikimedia/Wikidata/Panoramax + mini-mapa fallback adaptado ao tema). |
| `src/modules/tmdb.js` | Integração com a API do TMDB (v3/v4): explorador completo, preenchimento individual no editor (`tmOne`) e enriquecimento de filmes existentes (`enrichTMDB`). |
| `src/modules/features.js` | Mapa Leaflet (tiles claros/escuros conforme tema), roleta, retrospectiva anual (*Nosso Ano*), geração de cards compartilháveis em Canvas (adaptados ao tema), export `.ics`, listas temáticas e rewatches. |
| `src/modules/editor.js` | Modal de criação/edição, anexos (foto/PDF + visualizador tela cheia), importação Letterboxd (ZIP/CSV) e backup/restauração JSON/CSV. |
| `src/modules/views.js` | Telas (*Início*, coleções com cache de busca `WeakMap`, *Agenda/Calendário*, *Mesa* lista/mapa/ranking/sugestões e *Ajustes*). |
| `src/modules/ui-fx.js` | Micro-interações (tilt/spotlight em desktop, contador animado, carimbo de nota, View Transitions e confete). |
| `src/app.js` | Bootstrap, ligação de `hooks` e delegação centralizada de eventos (`data-act`). |
| `src/sw.js` | Template do Service Worker (pré-cache do shell + assets com hash, cache de fontes e `vendor/`). |

---

## 3. Modelo de dados

### IndexedDB (`nos-dois`)
- Store `kv`:
  - `state` → `{ v: 1, names: [string, string], items: Item[], lists: List[], theme: string }`
  - `sync` → metadados de sincronização (`cid`, `uid`, `sig`, `isig`, `aup`, `dirty`, `dirtyImgs`, `pendingDeletes`, `lastPullItems`, `lastPullImgs`).
  - `tmdbKey` → chave v3 ou token v4 do TMDB (**nunca vai para backup nem nuvem**).
- Store `img`:
  - Chave `<itemId>` → `Blob` WebP/JPEG da capa/foto do registro.
  - Chave `a:<attId>` → `Blob` de anexo de evento (imagem ou PDF até 6 MB).

### Schema de `Item`
```js
{
  id, kind: "filme" | "rest" | "show",
  title, orig, year, director, genre,
  sub, seasons, progress, seriesStatus,      // séries (sub: "serie" em kind: "filme")
  status: "visto" | "quero", want,
  date, dateEnd, where,
  rating, ra, rb,                            // rating = coupleAvg(ra, rb)
  lbRating, lbUri, lbRank, lbDecade,
  notes, tags, rewatches,
  cuisine, price, dishes, hr, osm,           // restaurantes
  etype, city, artists, cost, ticket, hl, att, // eventos
  tmdbId, tm,                                // metadados TMDB
  src, edited, created
}
```
- **Regra de compatibilidade:** campos novos devem ser sempre opcionais; não renomeie campos existentes sem migração em `loadAll()`.
- **Nota do casal:** `rating` é sempre a média de `ra` e `rb` (`coupleAvg`/`coupleSync`). Se apenas uma pessoa avaliou, `rating` fica `null` e o item aparece em *Por avaliar*.
- **Filmes e Séries:** séries são subcategoria de `kind: "filme"` (`sub: "serie"`). Em *Queremos ver*, entram itens com `isWant(i)` (`want: true` ou data definida).
- **Novos tipos de registro:** devem passar pelos helpers `KUI`, `KOF`, `KNAME`, `kc`, `kcs`, `kIcon` em `src/lib/pure.js`.

---

## 4. Temas
Definidos em `THEMES` (`src/modules/state.js`) e aplicados via variáveis CSS em `document.documentElement`:
- Claros: `caldeirao`, `azulejo`, `tropicalia`, `polaroid`.
- Escuros: `pelicula`, `catedral`.
- A escolha é salva em `S.theme` (IndexedDB + backup JSON) e espelhada em `localStorage.nd_theme` para pintura instantânea antes do boot.
- Canvas (cards compartilháveis e mini-mapa fallback) e Leaflet devem sempre ler as cores e fontes do tema ativo (`getTheme()`), nunca cores fixas.

---

## 5. Sincronização (Plano Spark)
- Sem Cloud Functions; roda 100% no cliente via SDK modular do Firebase carregado sob demanda.
- Coleções no Firestore: `users/{uid}`, `invites/{code}`, `couples/{cid}` e subcoleções `items/{id}`, `imgs/{id}`, `files/{attId}_{n}`.
- Regras em `firestore.rules` (validação estrita de schema, limites de tamanho e membership) e `storage.rules` (bloqueio total, pois Cloud Storage não é usado).
- Configuração `FB_CFG` injetada em build time via `define: { __FIREBASE_CONFIG__ }` a partir de `FIREBASE_WEB_CONFIG` (CI) ou `firebase.config.local.json` (local). Sem config, o app opera em modo 100% local/offline.

---

## 6. Qualidade e testes
Antes de publicar qualquer alteração:
1. `npm test` — valida todas as funções puras em `tests/pure.test.mjs`.
2. `npm run build` — valida bundling ESM, minificação e geração dos artefatos em `public/`.
3. `npm run test:e2e` — valida fluxos críticos (navegação, CRUD, IndexedDB, Letterboxd, temas, layout mobile) no Playwright.

O workflow `.github/workflows/ci.yml` executa `test-and-build` e `e2e` em `main` e `feat/**`, e faz deploy automático no Hosting ao dar push na `main` quando os secrets do Firebase estão configurados.
