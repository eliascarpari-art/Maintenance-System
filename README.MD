# Sistema de Manutenção de Equipamentos

**Autor:** Eliã Scarpari

## Sobre o projeto

O Sistema de Manutenção de Equipamentos é uma aplicação web desenvolvida para facilitar o gerenciamento e o controle de equipamentos, permitindo organizar informações, acompanhar situações de manutenção e administrar os recursos cadastrados.

O objetivo é centralizar as informações dos equipamentos e oferecer uma ferramenta simples e organizada para auxiliar no controle das manutenções.

## Tecnologias utilizadas

**Frontend**
- HTML5
- CSS3
- JavaScript (ES Modules)
- Bootstrap 5.3

**Backend**
- Node.js
- Express
- Prisma ORM

**Banco de dados e serviços**
- PostgreSQL (Supabase)
- Firebase Authentication
- Firebase Admin SDK
- Supabase Storage

## Funcionalidades

- Cadastro, edição, consulta e exclusão de equipamentos.
- Gerenciamento de categorias.
- Gerenciamento de locais.
- Gerenciamento de técnicos.
- Controle de situação dos equipamentos.
- Upload e visualização de fotos dos equipamentos.
- Dashboard com indicadores e informações gerais.
- Pesquisa e filtragem de registros.
- Autenticação de usuários.
- Controle de permissões por nível de acesso.

## Segurança e controle de acesso

O sistema utiliza o Firebase Authentication para autenticação dos usuários e o Firebase Admin SDK para validar os tokens enviados pelo frontend.

O controle de acesso utiliza três níveis de permissão:

- **Admin:** acesso administrativo ao sistema.
- **Editor:** pode realizar operações de cadastro, edição e exclusão permitidas.
- **Viewer:** possui acesso somente à visualização dos dados.

O backend valida as permissões antes de permitir operações protegidas.

## Como executar localmente

### Pré-requisitos

- Node.js 20 ou superior (com npm).
- Projeto configurado no Supabase.
- Projeto configurado no Firebase.
- Provedor de autenticação E-mail/Senha ativado no Firebase.

### Backend

1. Entre na pasta do backend:

   ```powershell
   cd backend
   ```

2. Instale as dependências:

   ```powershell
   npm install
   ```

3. Copie o arquivo `.env.example` para `.env` e configure as variáveis:

   - `DATABASE_URL`: conexão do Supabase pelo pooler (porta 6543, com `?pgbouncer=true`).
   - `DIRECT_URL`: conexão direta do Supabase (porta 5432), utilizada pelo Prisma Migrate.
   - `GOOGLE_APPLICATION_CREDENTIALS`: caminho do JSON da conta de serviço do Firebase Admin, relativo à pasta `backend/`.
   - `PORT`: porta do servidor (opcional, padrão 3000).
   - `CORS_ORIGINS`: origens adicionais permitidas pelo CORS (opcional).

   O arquivo JSON da conta de serviço deve ficar em `backend/secrets/`.

   **Importante:** nunca envie o arquivo `.env` ou o JSON da conta de serviço para o GitHub.

4. Gere o Prisma Client e verifique as migrações:

   ```powershell
   npx prisma generate
   npx prisma migrate status
   ```

   Caso existam migrações pendentes:

   ```powershell
   npx prisma migrate deploy
   ```

5. Inicie o servidor:

   ```powershell
   npm run dev
   ```

   Ou, sem recarga automática:

   ```powershell
   npm start
   ```

   Por padrão, o servidor estará disponível em:

   `http://localhost:3000`

   As rotas protegidas exigem o cabeçalho:

   ```http
   Authorization: Bearer <Firebase ID Token>
   ```

### Frontend

1. Abra a pasta `frontend/` no VS Code.
2. Inicie o Live Server na porta 5500.
3. Acesse:

   `http://127.0.0.1:5500/login.html`

   Também é possível utilizar:

   `http://localhost:5500/login.html`

4. Caso utilize `127.0.0.1`, adicione esse domínio em Firebase Console > Authentication > Settings > Authorized domains.

**Observações:**
- Não abra os arquivos HTML diretamente pelo `file://`.
- A URL da API é configurada em `frontend/js/api.js`, na variável `API_BASE_URL`.

## Estrutura do projeto

```text
Maintenance-System/
│
├── backend/
│   ├── prisma/
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── middlewares/
│   ├── config/
│   └── server.js
│
├── frontend/
│   ├── css/
│   ├── js/
│   ├── pages/
│   └── login.html
│
└── README.md
```

*A estrutura acima é ilustrativa e pode ser ajustada conforme a organização atual das pastas.*

## Autor

Desenvolvido por **Eliã Scarpari**.