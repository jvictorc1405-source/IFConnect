require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./db");

const authRoutes = require("./routes/authRoutes");
const profileRoutes = require("./routes/profileRoutes");
const projectRoutes = require("./routes/projectRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const evaluationRoutes = require("./routes/evaluationRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();
app.use(cors());
app.use(express.json({ limit: "15mb" }));

// Garante a criação da tabela de notificações e coluna de anexo no PostgreSQL automaticamente
pool
  .query(
    `CREATE TABLE IF NOT EXISTS notificacoes (
       id SERIAL PRIMARY KEY,
       usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
       titulo VARCHAR(180) NOT NULL,
       mensagem TEXT NOT NULL,
       lida BOOLEAN DEFAULT FALSE,
       data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
     )`
  )
  .catch((err) => console.error("Erro ao verificar tabela notificacoes:", err));

pool
  .query(`ALTER TABLE projetos ADD COLUMN IF NOT EXISTS anexo_conteudo TEXT`)
  .catch((err) =>
    console.error("Erro ao verificar coluna anexo_conteudo:", err)
  );

// Registro das rotas modulares
app.use("/auth", authRoutes);
app.use("/profiles", profileRoutes);
app.use("/projects", projectRoutes);
app.use("/", applicationRoutes);
app.use("/", evaluationRoutes);
app.use("/notifications", notificationRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`Servidor IFConnect rodando na porta ${PORT}`)
);