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
1. Abra o arquivo `backend/db.js` e coloque sua senha do PostgreSQL.
2. No terminal, entre na pasta `backend` e execute:
   ```bash
   npm install
   npm start
   ```

### 3. Aplicativo Mobile (Expo)
1. Abra o arquivo `mobile/src/services/api.js` e substitua pelo IP local do seu computador (ex: `http://192.168.1.15:3000`).
2. No terminal, entre na pasta `mobile` e execute:
   ```bash
   npm install
   npx expo start
   ```
3. Escaneie o QR Code com o aplicativo **Expo Go** no seu celular.

## Contas de Teste (Já cadastradas no banco)
- **Aluno:** `joao.sousa@acad.ifma.edu.br` | Senha: `123456`
- **Professor:** `abilio.coelho@ifma.edu.br` | Senha: `123456`
