# Nós Dois

PWA offline-first para casais registrarem **filmes e séries**, **restaurantes (Mesa)**, **eventos (shows/festivais)** e **agenda** a dois, com sincronização gratuita no plano Spark do Firebase.

## Funcionalidades
- **Filmes & Séries:** abas *Queremos ver*, *Já vimos*, *Geral* e *Por avaliar*; notas individuais com cálculo automático da média do casal; rewatches; importação pessoal do Letterboxd (ZIP/CSV) e integração completa com a API do **TMDB** (explorar, ficha técnica, pôster em português, trailers e onde assistir no Brasil).
- **Mesa (Restaurantes):** visitas agrupadas por lugar, ranking, sugestões com filtro *aberto agora* e custo-benefício, mapa interativo (Leaflet + CARTO), busca pontual no OpenStreetMap e fotos públicas automáticas (OSM/Wikimedia/Panoramax + mini-mapa fallback).
- **Eventos:** shows, festivais, raves e baladas com line-up, gasto, status do ingresso, anexos (foto ou PDF offline via `pdf.js`) e painel do dia do evento.
- **Agenda, Listas & Retrospectiva:** visão lista/calendário, exportação `.ics` individual e em lote, listas temáticas, roleta *"O que vamos fazer hoje?"*, retrospectiva anual (*Nosso Ano*) e cards compartilháveis adaptados ao tema ativo.
- **6 Temas:** *Caldeirão*, *Película Noturna* (dark), *Azulejo Solar*, *Tropicália Vinil*, *Polaroid Pop* e *Catedral Noturna* (dark).
- **Offline-first & Sync do casal:** armazenamento local em IndexedDB, backup/restauração JSON, exportação CSV e sincronização incremental via Google Auth + Firestore.

## Início rápido
Requer **Node.js 20+** (CI usa Node 22).

```bash
npm ci
npm run dev       # build + servidor local em http://localhost:5173
```

### Comandos
| Comando | Ação |
|---|---|
| `npm test` | Roda testes unitários (`node --test tests/*.test.mjs`) |
| `npm run test:e2e` | Roda build + testes E2E com Playwright (`tests/e2e/`) |
| `npm run build` | Compila `src/` com `esbuild` para `public/app.<hash>.{js,css}` + `index.html` + `sw.js` |
| `npm run dev` | Compila e inicia servidor local na porta `5173` |
| `npm run deploy` | Compila e publica Hosting + `firestore.rules` no Firebase |
| `npm run deploy:site` | Compila e publica apenas o Firebase Hosting |

## Documentação
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — arquitetura do projeto, módulos ES, modelo de dados, sync Spark, temas e convenções de desenvolvimento.
- **[docs/SETUP-TMDB.md](docs/SETUP-TMDB.md)** — como obter sua própria chave gratuita da API do TMDB e ativar busca, pôsteres e fichas de filmes no app.
- **[docs/SETUP-FIREBASE.md](docs/SETUP-FIREBASE.md)** — como configurar seu próprio projeto Firebase (Auth Google, Firestore, regras e CI/CD no GitHub Actions).

## Instalar no celular
- **iPhone (Safari):** abrir o site › Compartilhar › *Adicionar à Tela de Início*.
- **Android (Chrome):** menu `⋮` › *Instalar app*.
- **Desktop (Chrome/Edge):** ícone de instalação na barra de endereço.
