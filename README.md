# IFConnect — Plataforma Mobile de Projetos Acadêmicos

Estrutura do projeto pronto para execução:

- `database/schema.sql`: Criação do banco PostgreSQL e dados iniciais de teste.
- `backend/`: API RESTful em Node.js + Express.
- `mobile/`: Aplicativo React Native (Expo).

## Passo a Passo para Executar

### 1. Banco de Dados (PostgreSQL)

1. Crie um banco de dados chamado `ifconnect`.
2. Execute o script `database/schema.sql`.

### 2. Back-end (Node.js)

1. Crie um arquivo `.env` dentro da pasta `backend/` com as credenciais do banco:
   ```env
   DB_USER=postgres
   DB_HOST=localhost
   DB_NAME=ifconnect
   DB_PASSWORD=sua_senha_postgres
   DB_PORT=5432
   PORT=3000
   ```

### 3. Aplicativo Mobile (Expo)

Crie um arquivo .env dentro da pasta `mobile/` e coloque o IP local do seu computador:

EXPO_PUBLIC_API_URL=[http://192.168.1.15:3000](http://192.168.1.15:3000)

```bash
npm install
npx expo start
```

3. Escaneie o QR Code com o aplicativo **Expo Go** no seu celular.

## Contas de Teste (Já cadastradas no banco)

- **Aluno:** `joao.sousa@acad.ifma.edu.br` | Senha: `123456`
- **Professor:** `abilio.coelho@ifma.edu.br` | Senha: `123456`
