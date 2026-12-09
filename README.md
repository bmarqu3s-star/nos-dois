# Nós Dois — diário a dois (PWA no Firebase Hosting, plano Spark)

PWA instalável no celular e no computador para o casal registrar **filmes**, **restaurantes (Mesa)**, **eventos (shows/festivais)** e **agenda**, com funcionamento offline-first e sincronização gratuita no plano Spark do Firebase.

## Funcionalidades principais
- **Filmes:** lista "Queremos ver", "Já vimos", "Por avaliar", notas individuais e média do casal, rewatches, importação do Letterboxd e explorador integrado ao **TMDB** (pôsteres, sinopse, elenco, trailers e onde assistir no Brasil).
- **Mesa (Restaurantes):** visitas por lugar, ranking, sugestões (com filtro "aberto agora" e custo-benefício), importação de Curitiba via **OpenStreetMap** (Overpass/Nominatim) com fotos Nível A (Wikimedia Commons/Wikidata), **mapa** e **roleta** para decidir onde ir.
- **Eventos:** festivais, raves e shows com line-up, custo, status do ingresso, anexos de ingresso/line-up (foto ou PDF offline via `pdf.js`) e painel do "dia do evento".
- **Agenda & Retrospectiva:** visão lista/calendário, exportação `.ics`, **retrospectiva anual** e geração de **card compartilhável**.
- **Sincronização do casal (offline-first):** dados locais no IndexedDB com sincronização incremental via Login Google + Firestore (regras em `firestore.rules`), além de backup/restauração em JSON.

## Estrutura
```
src/
  index.html         ← template HTML
  styles.css         ← tema único Caldeirão
  lib/pure.js        ← funções puras (cobertas por testes unitários)
  modules/           ← state, sync, osm, tmdb, features, editor, views
  app.js             ← bootstrap e navegação
  data/catalog.js    ← catálogo inicial (compilado para public/catalog.json)
  sw.js              ← template do Service Worker
  vendor/            ← pdf.js local (offline)
scripts/build.mjs    ← concatena, minifica CSS/JS, valida sintaxe e carimba versão
tests/pure.test.mjs  ← suíte de testes unitários (node --test)
public/              ← artefatos gerados para publicação no Firebase Hosting
firestore.rules      ← regras de segurança do Firestore
.github/workflows/   ← CI (testes + build) e deploy automático no push para main
```

## Comandos
Requer Node 20+ (CI usa Node 22).

- `npm test` — executa os testes unitários (`node --test tests/*.test.mjs`).
- `npm run test:e2e` — executa o build e a suíte E2E no Playwright (`tests/e2e/`).
- `npm run build` — gera `public/` minificado e valida a sintaxe do JS.
- `npm run dev` — faz o build e sobe servidor local em `http://localhost:5173`.
- `npm run deploy` — faz o build e publica Hosting + `firestore.rules` no projeto configurado em `.firebaserc`.
- `npm run deploy:site` — publica apenas o Hosting.

## Como configurar seu próprio Firebase (para quem clonar)
O app funciona 100% local/offline mesmo sem Firebase. Para ativar login Google, sincronização do casal e deploy no Firebase Hosting (plano Spark gratuito):

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com/), ative **Authentication (Google)** e **Cloud Firestore** (modo produção).
2. Copie os arquivos de exemplo e preencha com os dados do seu projeto:
   - `firebase.config.example.json` → `firebase.config.local.json` (configuração Web App do Firebase)
   - `.firebaserc.example` → `.firebaserc` (seu `projectId`)
   *(Ambos os arquivos locais estão no `.gitignore` e nunca são enviados ao Git.)*
3. **Entrar no Firebase CLI:** `npm run login`.
4. **Publicar manualmente:** `npm run deploy` (compila `public/` com sua configuração local e publica Hosting + `firestore.rules`).
5. **Deploy automático (GitHub Actions):** o workflow [ci.yml](.github/workflows/ci.yml) roda testes e build em todo push/PR e publica no Firebase Hosting ao dar push na `main` quando estes 3 secrets estiverem configurados no repositório:
   - `FIREBASE_SERVICE_ACCOUNT` — JSON da Service Account para deploy no Hosting
   - `FIREBASE_PROJECT_ID` — ID do seu projeto Firebase
   - `FIREBASE_WEB_CONFIG` — conteúdo JSON do seu `firebase.config.local.json`
   *(Obs.: alterações em `firestore.rules` continuam sendo publicadas via `npm run deploy`.)*

## Instalar no celular
- **iPhone (Safari):** abrir o endereço › Compartilhar › Adicionar à Tela de Início.
- **Android (Chrome):** menu ⋮ › Instalar app.
- **Computador (Chrome/Edge):** ícone de instalar na barra de endereço.

## TMDB: explorar, pôsteres e fichas
Em **Ajustes › Pôsteres brasileiros e dados (TMDB)**, cole uma chave gratuita de https://www.themoviedb.org/settings/api. A chave fica salva apenas no aparelho e não vai para backup ou nuvem.
