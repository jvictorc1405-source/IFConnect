const express = require("express");
const pool = require("../db");
const { autenticarToken } = require("../middlewares/auth");

const router = express.Router();

router.get(
  "/teachers/:avaliadorId/evaluations",
  autenticarToken,
  async (req, res) => {
    const { avaliadorId } = req.params;
    try {
      const result = await pool.query(
        `SELECT 
           pa.id,
           pa.projeto_id,
           pa.decisao,
           pa.justificativa,
           pa.data_avaliacao,
           p.titulo AS projeto_titulo,
           p.area_pesquisa,
           u.nome_completo AS aluno_nome
         FROM pareceres pa
         JOIN projetos p ON p.id = pa.projeto_id
         JOIN usuarios u ON u.id = p.autor_id
         WHERE pa.avaliador_id = $1
         ORDER BY pa.data_avaliacao DESC`,
        [avaliadorId]
      );
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.put("/evaluations/:evaluationId", autenticarToken, async (req, res) => {
  const { evaluationId } = req.params;
  const { decisao, justificativa } = req.body;

  if (!justificativa || justificativa.trim().length < 5) {
    return res
      .status(400)
      .json({ error: "A justificativa técnica/pedagógica é obrigatória." });
  }

  try {
    const updateRes = await pool.query(
      `UPDATE pareceres 
       SET decisao = $1, justificativa = $2, data_avaliacao = CURRENT_TIMESTAMP
       WHERE id = $3 
       RETURNING *`,
      [decisao, justificativa.trim(), evaluationId]
    );

    if (updateRes.rows.length === 0) {
      return res.status(404).json({ error: "Avaliação não encontrada." });
    }

    const parecer = updateRes.rows[0];

    if (decisao === "Adotado") {
      await pool.query(
        `UPDATE projetos SET status = 'Adotado', orientador_id = $1 WHERE id = $2`,
        [parecer.avaliador_id, parecer.projeto_id]
      );
    } else {
      const novoStatus = decisao === "Inviavel" ? "Encerrado" : decisao;
      await pool.query(
        `UPDATE projetos 
         SET status = $1, 
             orientador_id = CASE WHEN orientador_id = $2 THEN NULL ELSE orientador_id END
         WHERE id = $3`,
        [novoStatus, parecer.avaliador_id, parecer.projeto_id]
      );
    }

    const infoRes = await pool.query(
      `SELECT p.autor_id, p.titulo, u.nome_completo AS avaliador_nome
       FROM projetos p
       JOIN usuarios u ON u.id = $1
       WHERE p.id = $2`,
      [parecer.avaliador_id, parecer.projeto_id]
    );

    if (infoRes.rows.length > 0) {
      const { autor_id, titulo, avaliador_nome } = infoRes.rows[0];
      await pool.query(
        `INSERT INTO notificacoes (usuario_id, titulo, mensagem) VALUES ($1, $2, $3)`,
        [
          autor_id,
          `✏️ Parecer atualizado: ${decisao}`,
          `${avaliador_nome} atualizou a avaliação da ideia "${titulo}" para "${decisao}". Parecer: "${justificativa.trim()}"`,
        ]
      );
    }

    res.json(parecer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;