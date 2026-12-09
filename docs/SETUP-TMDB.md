# Configurar sua chave da API do TMDB

O **Nós Dois** usa a API pública e gratuita do **The Movie Database (TMDB)** para buscar filmes, baixar pôsteres em português, preencher sinopse, elenco, direção, duração, classificação indicativa, trailer e onde assistir no Brasil (JustWatch).

Cada usuário deve usar **sua própria chave gratuita**. Ela fica salva apenas localmente no IndexedDB do seu navegador (`kv/tmdbKey`) e **nunca é enviada para backups JSON nem para o Firestore**.

---

## Passo a passo para obter sua chave (gratuito)

1. Crie uma conta (ou faça login) em **[themoviedb.org/signup](https://www.themoviedb.org/signup)**.
2. Confirme seu e-mail.
3. Acesse **[themoviedb.org/settings/api](https://www.themoviedb.org/settings/api)** (menu do perfil › *Configurações* › *API*).
4. Clique em **Criar** (ou *Solicitar uma chave de API*) e escolha **Developer** (uso pessoal/não comercial).
5. Aceite os termos de uso e preencha o formulário breve:
   - **Application Name:** `Nós Dois` (ou o nome que preferir).
   - **Application URL:** o endereço do seu app (ex.: `http://localhost:5173` ou sua URL do Firebase Hosting).
   - **Application Summary:** uso pessoal para diário de filmes a dois.
6. Após a aprovação instantânea, você verá duas credenciais na página de API — **qualquer uma das duas funciona** no app:
   - **API Key (v3 auth):** string curta de 32 caracteres.
   - **API Read Access Token (v4 auth):** token JWT longo (enviado automaticamente como `Bearer`).

---

## Como ativar no app

1. Abra o app **Nós Dois** e vá em **Ajustes › TMDB: pôsteres, fichas e descoberta**.
2. Cole a **Chave da API (v3)** ou o **Token (v4)** no campo indicado. O salvamento é automático ao sair do campo.
3. A partir daí, você pode:
   - Clicar em **Explorar o TMDB** (em *Filmes* ou *Ajustes*) para buscar filmes, ver o que está em cartaz no Brasil, descobrir por gênero/streaming ou receber recomendações com base nas notas do casal.
   - Ao cadastrar ou editar um filme, usar **Preencher pelo TMDB** para puxar ficha técnica e pôster automaticamente.
   - Em *Ajustes*, clicar em **Completar o que falta nos meus filmes** (útil após importar do Letterboxd) para baixar pôsteres e fichas técnicas dos filmes já cadastrados.

---

## Privacidade e atribuição
- A chave fica restrita ao aparelho onde foi colada; se usar o app em dois celulares, cole a chave em cada um deles.
- Não compartilhe sua chave em repositórios públicos.
- Os avisos de atribuição ao **TMDB** e ao **JustWatch** já exibidos na interface devem ser mantidos conforme os termos da API.
