const express = require("express");
const pool = require("../db");
const { autenticarToken } = require("../middlewares/auth");

const router = express.Router();

router.get("/student/:userId", autenticarToken, async (req, res) => {
  const { userId } = req.params;
  try {
    const userRes = await pool.query(
      "SELECT id, nome_completo, email_institucional, campus FROM usuarios WHERE id = $1",
      [userId]
    );
    const currRes = await pool.query(
      "SELECT * FROM perfis_aluno WHERE usuario_id = $1",
      [userId]
    );
    const habRes = await pool.query(
      `SELECT h.id, h.nome, h.categoria FROM habilidades h
       JOIN usuario_habilidades uh ON uh.habilidade_id = h.id WHERE uh.usuario_id = $1`,
      [userId]
    );
    res.json({
      usuario: userRes.rows[0],
      curriculo: currRes.rows[0] || null,
      habilidades: habRes.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put(
  "/student/curriculum/:userId",
  autenticarToken,
  async (req, res) => {
    const { userId } = req.params;
    const {
      curso,
      nivel_ensino,
      periodo_ou_ano,
      disponibilidade_horas,
      resumo_biografia,
      link_lattes,
      link_github_portfolio,
      habilidades,
    } = req.body;
    try {
      await pool.query(
        `INSERT INTO perfis_aluno (usuario_id, curso, nivel_ensino, periodo_ou_ano, disponibilidade_horas, resumo_biografia, link_lattes, link_github_portfolio)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (usuario_id) DO UPDATE SET
         curso = EXCLUDED.curso, nivel_ensino = EXCLUDED.nivel_ensino, periodo_ou_ano = EXCLUDED.periodo_ou_ano,
         disponibilidade_horas = EXCLUDED.disponibilidade_horas, resumo_biografia = EXCLUDED.resumo_biografia,
         link_lattes = EXCLUDED.link_lattes, link_github_portfolio = EXCLUDED.link_github_portfolio`,
        [
          userId,
          curso,
          nivel_ensino,
          periodo_ou_ano,
          disponibilidade_horas,
          resumo_biografia,
          link_lattes,
          link_github_portfolio,
        ]
      );

      if (Array.isArray(habilidades)) {
        await pool.query(
          "DELETE FROM usuario_habilidades WHERE usuario_id = $1",
          [userId]
        );
        for (const nomeHab of habilidades) {
          const clean = nomeHab.trim();
          if (!clean) continue;
          const habInsert = await pool.query(
            `INSERT INTO habilidades (nome, categoria) VALUES ($1, 'Tecnica')
             ON CONFLICT (nome) DO UPDATE SET nome = EXCLUDED.nome RETURNING id`,
            [clean]
          );
          await pool.query(
            "INSERT INTO usuario_habilidades (usuario_id, habilidade_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
            [userId, habInsert.rows[0].id]
          );
        }
      }
      res.json({ message: "Mini-Lattes atualizado com sucesso!" });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;