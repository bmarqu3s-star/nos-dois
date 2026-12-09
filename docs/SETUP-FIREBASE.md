# Configurar seu próprio Firebase (Plano Spark gratuito)

O **Nós Dois** funciona 100% local/offline sem nenhuma conta na nuvem. Siga este guia apenas se quiser ativar **login Google**, **sincronização em tempo real entre o casal** e **publicação no Firebase Hosting** (tudo dentro da cota gratuita do plano Spark, sem Cloud Functions).

---

## 1. Criar o projeto no Firebase Console

1. Acesse **[console.firebase.google.com](https://console.firebase.google.com/)** e crie um novo projeto.
2. No menu **Authentication**:
   - Clique em *Começar* e ative o provedor **Google**.
   - Em *Configurações › Domínios autorizados*, garanta que `localhost` e o domínio do seu Hosting (`<seu-projeto>.web.app`) estejam listados.
3. No menu **Firestore Database**:
   - Crie o banco em **modo produção** (escolha a região mais próxima, ex.: `southamerica-east1`).
4. Em **Configurações do projeto › Seus aplicativos**:
   - Adicione um aplicativo **Web** (`</>`) e copie o objeto `firebaseConfig`.

---

## 2. Configurar arquivos locais (ignorados no Git)

Na raiz do projeto, crie os dois arquivos locais a partir dos modelos versionados:

1. Copie `firebase.config.example.json` para `firebase.config.local.json` e preencha com seu `firebaseConfig`:
   ```json
   {
     "apiKey": "...",
     "authDomain": "seu-projeto.firebaseapp.com",
     "projectId": "seu-projeto",
     "storageBucket": "seu-projeto.firebasestorage.app",
     "messagingSenderId": "...",
     "appId": "..."
   }
   ```
2. Copie `.firebaserc.example` para `.firebaserc` e preencha com o ID do seu projeto:
   ```json
   {
     "projects": {
       "default": "seu-projeto"
     }
   }
   ```

> Ambos os arquivos estão no `.gitignore` e nunca devem ser commitados.

---

## 3. Publicar manualmente (Hosting + Regras)

```bash
npm ci
npm run login      # autentica no Firebase CLI
npm run deploy     # compila public/ com seu config local e publica Hosting + firestore.rules
```

> O app não usa Cloud Storage (`storage.rules` bloqueia qualquer leitura/escrita por padrão).

---

## 4. Deploy automático via GitHub Actions (opcional)

O workflow `.github/workflows/ci.yml` executa testes unitários, build e Playwright E2E em todo push/PR. Ao dar push na `main`, ele também publica no Firebase Hosting automaticamente se estes **3 Secrets** estiverem cadastrados em *Settings › Secrets and variables › Actions* do seu repositório:

| Secret | Conteúdo |
|---|---|
| `FIREBASE_PROJECT_ID` | ID do seu projeto Firebase (ex.: `meu-nos-dois`) |
| `FIREBASE_WEB_CONFIG` | Conteúdo JSON completo do seu `firebase.config.local.json` |
| `FIREBASE_SERVICE_ACCOUNT` | JSON da Service Account com permissão de deploy no Hosting |

> Alterações em `firestore.rules` continuam sendo publicadas via `npm run deploy`.
