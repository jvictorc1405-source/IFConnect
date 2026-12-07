const express = require("express");
const pool = require("../db");
const { autenticarToken } = require("../middlewares/auth");

const router = express.Router();

// Listar notificações de um usuário
router.get("/:userId", autenticarToken, async (req, res) => {
  const { userId } = req.params;
  try {
    const result = await pool.query(
      `SELECT * FROM notificacoes WHERE usuario_id = $1 ORDER BY data_criacao DESC`,
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Marcar todas as notificações do usuário como lidas
router.patch("/:userId/read-all", autenticarToken, async (req, res) => {
  const { userId } = req.params;
  try {
    await pool.query(
      `UPDATE notificacoes SET lida = TRUE WHERE usuario_id = $1`,
      [userId]
    );
    res.json({ message: "Notificações marcadas como lidas." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;