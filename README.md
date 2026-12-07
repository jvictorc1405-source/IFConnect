# 📱 IFConnect — Plataforma Mobile de Projetos Acadêmicos

O **IFConnect** é uma plataforma mobile full-stack desenvolvida para conectar **discentes** e **docentes** no ecossistema de pesquisa e extensão acadêmica (PIBIC, PIBITI, PIVIC e Extensão), centralizando a divulgação de vagas de pesquisa, submissão de ideias de alunos com anexos, avaliação técnica e seleção de equipes.

---

## 🚀 Funcionalidades Principais

### 🎓 Perfil Discente (Aluno)
- **Autenticação Institucional Automática:** Cadastro e login com identificação automática de perfil via domínio institucional (`@acad.ifma.edu.br` para Alunos e `@ifma.edu.br` para Docentes).
- **Mini-Lattes (Currículo Acadêmico):** Cadastro e edição de curso, nível de ensino, período/ano, disponibilidade de horas semanais, biografia, links externos (Currículo Lattes e GitHub/Portfólio) e tags de habilidades técnicas.
- **Mural de Vagas e Projetos:** Busca por área ou título, visualização detalhada de vagas abertas por docentes e candidatura com mensagem de motivação (com opção de editar ou cancelar inscrições).
- **Proposta de Novas Ideias com Anexos:** Submissão de ideias próprias de pesquisa com problema identificado, solução proposta e **anexo de documentos complementares** (PDF, DOC/DOCX, TXT ou imagens de até 10 MB).
- **Acompanhamento de Pareceres:** Visualização do status de avaliação das suas propostas e edição/exclusão das ideias publicadas.

### 👨‍🏫 Perfil Docente (Professor / Orientador)
- **Publicação e Gestão de Vagas:** Criação, edição e encerramento de projetos/vagas com definição de modalidade (PIBIC, PIBITI, etc.) e número de vagas disponíveis.
- **Triagem de Candidatos:** Visualização completa do Mini-Lattes de cada aluno inscrito e seleção de membros da equipe (`Selecionado` / `Não Selecionado`).
- **Mural de Ideias dos Discentes & Leitura de Anexos:** Avaliação de ideias propostas pelos alunos, com download sob demanda e visualização nativa dos documentos anexados diretamente no dispositivo.
- **Emissão e Edição de Pareceres:** Classificação técnica/pedagógica (`Adotado`, `Necessita Ajustes` ou `Inviável`) com justificativa detalhada.

### 🔔 Sistema de Notificações em Tempo Real
- Sino de notificações (`NotificacaoBell`) integrado ao cabeçalho das telas.
- Disparo automático de alertas sempre que um docente emite/atualiza um parecer sobre uma ideia ou seleciona um candidato para um projeto.

---

## 🛠️ Tecnologias Utilizadas

| Camada | Tecnologias |
| :--- | :--- |
| **Mobile (Front-end)** | React Native, Expo (SDK 54), React Navigation, AsyncStorage, `expo-document-picker`, `expo-file-system`, `expo-sharing` |
| **Back-end (API REST)** | Node.js, Express, `jsonwebtoken` (JWT), `bcryptjs`, `cors`, `dotenv` |
| **Banco de Dados** | PostgreSQL 15 (`pg` / `pg-pool`), Podman / Docker |

---

## 📂 Estrutura do Projeto

```text
IFConnect/
├── database/
│   └── schema.sql                 # Script de criação das tabelas e dados iniciais
├── backend/
│   ├── db.js                      # Pool de conexão com o PostgreSQL
│   ├── server.js                  # Entrypoint do Express, inicialização de tabelas e registro de rotas
│   ├── middlewares/
│   │   └── auth.js                # Geração e validação de tokens JWT
│   └── routes/
│       ├── authRoutes.js          # Cadastro e login (/auth)
│       ├── profileRoutes.js       # Dados e Mini-Lattes do aluno (/profiles)
│       ├── projectRoutes.js       # Projetos, ideias, anexos, candidaturas e avaliações (/projects)
│       ├── applicationRoutes.js   # Gestão de inscrições e seleção (/applications, /students)
│       ├── evaluationRoutes.js    # Histórico e edição de pareceres (/evaluations, /teachers)
│       └── notificationRoutes.js  # Listagem e leitura de notificações (/notifications)
└── mobile/
    └── src/
        ├── components/            # Componentes reutilizáveis (ex: NotificacaoBell)
        ├── services/              # Cliente HTTP autenticado (authFetch)
        ├── styles/                # Tema e estilos globais
        └── screens/
            ├── aluno/             # Telas do fluxo discente (Mural, PublicarAlunoScreen, Perfil)
            └── docente/           # Telas do fluxo docente (MuralDocenteScreen, Publicar, Perfil)
```

---

## 🗄️ Arquitetura de Dados e Armazenamento de Anexos

- **Banco Relacional (PostgreSQL):**
  - `usuarios`: Credenciais com senha criptografada em hash (`bcryptjs`), campus e tipo de perfil.
  - `perfis_aluno`, `habilidades` e `usuario_habilidades`: Estrutura normalizada (N:N) para o Mini-Lattes.
  - `projetos`: Armazena tanto vagas criadas por docentes (`origem = 'Docente'`) quanto propostas de alunos (`origem = 'Aluno'`), incluindo `anexo_nome` e `anexo_conteudo`.
  - `candidaturas`, `pareceres` e `notificacoes`: Controle de inscrições, histórico de avaliações e alertas automáticos.
- **Manipulação Segura de Documentos (Android / Expo Go):**
  - No **envio (Aluno)**, o arquivo selecionado via `DocumentPicker` é convertido para Base64 usando `fetch(uri)` + `FileReader`, contornando bloqueios de escopo de armazenamento do Android no Expo Go, e enviado ao back-end (configurado com `express.json({ limit: '15mb' })`).
  - Na **listagem (`GET /projects`)**, o conteúdo Base64 é omitido para manter a navegação leve e rápida, sendo carregado sob demanda apenas ao clicar em ler o documento (`GET /projects/:id/attachment`).
  - Na **leitura (Docente)**, o Base64 é gravado no cache autorizado do aplicativo via API moderna do `expo-file-system` (`new File(Paths.cache, ...)`) e aberto no visualizador nativo do aparelho via `expo-sharing`.

---

## 🔌 Endpoints da API REST

### Autenticação (`/auth`)
- `POST /auth/register` — Cadastra novo usuário validando e-mail institucional.
- `POST /auth/login` — Autentica usuário e retorna token JWT (validade de 7 dias).

### Perfis e Mini-Lattes (`/profiles`)
- `GET /profiles/student/:userId` — Retorna dados cadastrais, currículo e habilidades do aluno.
- `PUT /profiles/student/curriculum/:userId` — Atualiza ou cria o Mini-Lattes e vincula habilidades.

### Projetos, Ideias e Anexos (`/projects`)
- `GET /projects?origem=&busca=` — Lista projetos/ideias com filtros opcionais.
- `POST /projects` — Publica nova vaga (Docente) ou ideia com anexo opcional (Aluno).
- `GET /projects/:id/attachment` — Retorna o nome e o conteúdo Base64 do documento anexado.
- `PUT /projects/:id` — Edita título, área, problema, solução, modalidade ou vagas de um projeto.
- `DELETE /projects/:id` — Exclui um projeto/ideia.
- `POST /projects/:id/apply` — Inscreve um aluno em um projeto.
- `GET /projects/:id/applications` — Lista candidatos inscritos e seus currículos.
- `POST /projects/:id/evaluate` — Registra parecer docente sobre ideia de aluno e gera notificação.
- `GET /projects/:id/evaluations` — Lista pareceres de um projeto.

### Candidaturas (`/applications` e `/students`)
- `GET /students/:alunoId/applications` — Lista inscrições realizadas por um aluno.
- `PUT /applications/:applicationId` — Edita a mensagem de motivação da inscrição.
- `DELETE /applications/:applicationId` — Cancela inscrição.
- `PATCH /applications/:applicationId/status` — Atualiza status de seleção e notifica o aluno.

### Pareceres Docentes (`/teachers` e `/evaluations`)
- `GET /teachers/:avaliadorId/evaluations` — Lista avaliações emitidas pelo docente.
- `PUT /evaluations/:evaluationId` — Atualiza decisão/justificativa do parecer e notifica o aluno.

### Notificações (`/notifications`)
- `GET /notifications/:userId` — Lista notificações do usuário.
- `PATCH /notifications/:userId/read-all` — Marca todas as notificações do usuário como lidas.

---

## ⚙️ Passo a Passo para Executar o Projeto

### 1. Banco de Dados (PostgreSQL via Podman ou Docker)
Inicie o container do PostgreSQL configurado na porta `5432`:
```bash
podman start ifconnect-postgres
# Ou, caso utilize Docker:
# docker start ifconnect-postgres
```
*(Se for a primeira execução, execute o script `database/schema.sql` no banco criado.)*

### 2. Back-end (API Node.js)
1. Entre na pasta `backend` e instale as dependências:
   ```bash
   cd backend
   npm install
   ```
2. Configure o arquivo `.env` na pasta `backend/` com suas variáveis de ambiente:
   ```env
   PORT=3000
   DB_USER=postgres
   DB_HOST=localhost
   DB_NAME=ifconnect
   DB_PASSWORD=sua_senha
   DB_PORT=5432
   JWT_SECRET=sua_chave_secreta
   ```
3. Inicie o servidor:
   ```bash
   npm start
   ```

### 3. Aplicativo Mobile (React Native + Expo)
1. Em outro terminal, entre na pasta `mobile` e instale as dependências:
   ```bash
   cd mobile
   npm install
   npx expo install expo-sharing expo-file-system expo-document-picker
   ```
2. Verifique se o endereço IP configurado em `mobile/src/services/api.js` aponta para o IP local da máquina onde o back-end está rodando.
3. Inicie o servidor do Expo:
   ```bash
   npx expo start
   ```
4. Escaneie o QR Code com o aplicativo **Expo Go** no Android ou iOS.
