const express = require("express");
const bcrypt = require("bcryptjs");
const pool = require("../db");
const { gerarToken } = require("../middlewares/auth");

const router = express.Router();

router.post("/register", async (req, res) => {
  const { nome_completo, email_institucional, senha, campus } = req.body;

  if (!nome_completo || !email_institucional || !senha) {
    return res
      .status(400)
      .json({ error: "Nome, e-mail institucional e senha são obrigatórios." });
  }

  if (senha.length < 6) {
    return res
      .status(400)
      .json({ error: "A senha deve ter pelo menos 6 caracteres." });
  }

  const emailLimpo = email_institucional.trim().toLowerCase();

  let tipo_perfil = null;
  if (emailLimpo.endsWith("@acad.ifma.edu.br")) {
    tipo_perfil = "Aluno";
  } else if (emailLimpo.endsWith("@ifma.edu.br")) {
    tipo_perfil = "Docente";
  } else {
    return res.status(400).json({
      error:
        "Use um e-mail institucional válido (@acad.ifma.edu.br ou @ifma.edu.br).",
    });
  }

  try {
    const salt = await bcrypt.genSalt(10);
    const senhaHash = await bcrypt.hash(senha, salt);

    const result = await pool.query(
      `INSERT INTO usuarios (nome_completo, email_institucional, senha, tipo_perfil, campus)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, nome_completo, email_institucional, tipo_perfil, campus`,
      [
        nome_completo.trim(),
        emailLimpo,
        senhaHash,
        tipo_perfil,
        campus || "IFMA Campus Timon",
      ]
    );

    const novoUsuario = result.rows[0];
    const token = gerarToken(novoUsuario);

    res.status(201).json({ ...novoUsuario, token });
  } catch (err) {
    res.status(400).json({
      error: "Erro ao cadastrar usuário. Verifique se o e-mail já existe.",
    });
  }
});

router.post("/login", async (req, res) => {
  const { email_institucional, senha } = req.body;

  if (!email_institucional || !senha) {
    return res
      .status(400)
      .json({ error: "Informe o e-mail institucional e a senha." });
  }

  const emailLimpo = email_institucional.trim().toLowerCase();

  try {
    const result = await pool.query(
      `SELECT id, nome_completo, email_institucional, senha, tipo_perfil, campus 
       FROM usuarios WHERE email_institucional = $1`,
      [emailLimpo]
    );

    if (result.rows.length === 0) {
      return res
        .status(401)
        .json({ error: "Matrícula/e-mail ou senha inválidos." });
    }

    const usuario = result.rows[0];
    let senhaValida = false;

    if (usuario.senha.startsWith("$2a$") || usuario.senha.startsWith("$2b$")) {
      senhaValida = await bcrypt.compare(senha, usuario.senha);
    } else if (senha === usuario.senha) {
      senhaValida = true;
      const novoHash = await bcrypt.hash(senha, 10);
      await pool.query("UPDATE usuarios SET senha = $1 WHERE id = $2", [
        novoHash,
        usuario.id,
      ]);
    }

    if (!senhaValida) {
      return res
        .status(401)
        .json({ error: "Matrícula/e-mail ou senha inválidos." });
    }

    delete usuario.senha;
    const token = gerarToken(usuario);

    res.json({ ...usuario, token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;