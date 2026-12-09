# Nós Dois — instruções para o agente

PWA de diário a dois (filmes, restaurantes e eventos) hospedado no Firebase Hosting (plano Spark), sem bundler externo: `scripts/build.mjs` concatena e minifica os módulos em `src/` para gerar `public/index.html`, `public/catalog.json`, `public/sw.js` e `public/version.json`.

## Estrutura do código
- `src/index.html` — template HTML com marcadores `/* INLINE_CSS */` e `/* INLINE_JS */`.
- `src/styles.css` — estilos do tema único **Caldeirão**.
- `src/lib/pure.js` — funções puras (strings, datas, notas, CSV, horários OSM, sync/merge, Haversine, `.ics`, retrospectiva). Cobertas por `tests/pure.test.mjs`.
- `src/modules/state.js` — estado, migrações, IndexedDB `nos-dois` (stores `kv` e `img`), cache LRU de `Blob`/WebP e `dirtyIds`.
- `src/modules/sync.js` — sincronização offline-first do casal via Google Auth + Firestore.
- `src/modules/osm.js` — importação de restaurantes de Curitiba via OpenStreetMap (Overpass/Nominatim) e fotos OSM Nível A (`image`, `wikimedia_commons`, `wikidata`).
- `src/modules/tmdb.js` — integração TMDB (explorar, fichas, pôsteres, onde assistir no BR).
- `src/modules/features.js` — mapa, roleta, retrospectiva anual, card compartilhável, export `.ics` e rewatches.
- `src/modules/editor.js` — modal de criação/edição e anexos.
- `src/modules/views.js` — telas (Início, coleções, Agenda/Calendário, Mesa ranking/sugestões).
- `src/app.js` — bootstrap, navegação e eventos.
- `src/data/catalog.js` — catálogo base compilado para `public/catalog.json`.
- `src/sw.js` — template do Service Worker.
- `src/vendor/` — `pdf.js` local (Apache-2.0), copiado para `public/vendor/`.

## Regras
- **Edite apenas em `src/` (e `tests/`, `scripts/`, `firestore.rules`).** `public/index.html`, `public/catalog.json`, `public/sw.js` e `public/version.json` são artefatos gerados por `npm run build`.
- **Qualidade:** rode `npm test` (`node --test tests/*.test.mjs`) e `npm run build` (que valida a sintaxe do JS minificado com `node:vm`) antes de publicar. O CI em `.github/workflows/ci.yml` executa ambos em `main` e `feat/**`.
- **Dados:** IndexedDB `nos-dois` (stores `kv` e `img`). Estado em `kv/state`. Fotos em `img` (chave = id do item; otimizadas em WebP/Blob com cache LRU). A chave do TMDB fica em `kv/tmdbKey` e nunca vai para backup ou nuvem.
- **Item:** `{id, kind:'filme'|'rest'|'show', title, orig, year, director, genre, status:'visto'|'quero', date, dateEnd, where, rating, ra, rb, lbRating, lbUri, lbRank, lbDecade, notes, tags, cuisine, price, dishes, rewatches, tmdbId, tm, osm, att, src, edited}`. Campos novos são opcionais; nunca renomeie os existentes sem migrar.
- **Letterboxd:** casa filmes por título+ano (e `orig`+ano). Nunca sobrescreve notas do casal.
- **Tema:** tema único **Caldeirão** definido por variáveis CSS em `src/styles.css`.
- **Nota do casal:** `rating` = média de `ra` e `rb` (`coupleAvg`/`coupleSync`, recalculado ao carregar e ao salvar). Só existe com as duas notas; com só uma, o item fica "por avaliar". Registros antigos com `rating` e sem `ra`/`rb` mantêm a nota até serem avaliados.
- **Filmes (e Séries):** três abas (`quero`, `visto`, `geral`) + chip "Por avaliar" (`avaliar`) quando há pendência, além de filtro de sub-categoria (`Todos`, `Filmes`, `Séries`). Séries são uma **sub-categoria de `kind:'filme'`** com `sub:'serie'` e campos opcionais (`seasons`, `progress`, `seriesStatus`). "Queremos ver" = `isWant(i)` (`status:'quero'` com `want:true` ou data na agenda). Catálogo e importações em lote nascem sem `want` (aparecem só em Geral). `syncable` sobe o que tem `want` ou foi editado.
- **Listas temáticas:** armazenadas em `S.lists` (`[{id, name, desc, ids: []}]`), agrupando itens de qualquer categoria (filmes, séries, restaurantes e eventos), incluídas no backup JSON.
- **Agenda:** alterna Lista/Calendário (`ui.ag`, `calHTML`). Suporta exportação `.ics` individual (`buildICS`) e em lote (`buildBatchICS`), intervalos de múltiplos dias e rewatches de filmes (`itemDates`). Cabeçalho `.top` é sticky em `top:0` com `padding-top: env(safe-area-inset-top)`.
- **Restaurantes (Mesa):** importados de Curitiba via OpenStreetMap (`src/modules/osm.js`), com dedup por `osm.id` e nome, fotos Nível A (tags `image`, Wikimedia Commons, Wikidata) e atribuição ODbL visível. Um restaurante é um "lugar" derivado (`places()`, chave `plKey`) e cada visita é um item `rest`. Abas internas: lista, ranking, sugestões (com filtro "aberto agora" via `parseOH`/`ohState`) e mapa interativo.
- **Eventos (`kind:'show'`):** festivais, raves, shows e baladas com `etype`, `city`, `artists`, `where`, `date`+`dateEnd`, `cost`, `ticket`, `hl` e anexos (`it.att`: foto ou PDF até 6 MB, armazenados em `img` com chave `a:<id>`, visualizador tela cheia com `pdf.js` local, e painel "dia do evento"). Helpers `KUI/KOF/KNAME/kc/kcs/kIcon`: ao criar novo tipo de registro, passe por eles.
- **Plano Spark e Sync:** sem Cloud Functions. Login Google + Firestore (`couples/{cid}`, `items/{id}`, `imgs/{id}`, `files/{attId}_{n}`, `users/{uid}`, `invites/{código}`). A configuração `FB_CFG` não fica versionada no código: é injetada em build time por `scripts/build.mjs` via `FIREBASE_WEB_CONFIG` (CI) ou `firebase.config.local.json` (local, ignorado no Git); sem config, o app roda em modo 100% local/offline. Regras em `firestore.rules` (publicadas junto com o hosting via `npm run deploy`) e `storage.rules` (bloqueio total). Sync offline-first incremental (`u > lastPull`, `dirtyIds`, `SY.sig`/`SY.isig`, tombstones `del:true`, anexos em chunks de 700 mil caracteres, fotos > 900 KB não sobem).
- **TMDB:** chave em `kv/tmdbKey` (v3 ou v4). Atribuição ao TMDB e ao JustWatch precisa continuar visível.
