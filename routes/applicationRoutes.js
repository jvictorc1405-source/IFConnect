const express = require("express");
const pool = require("../db");
const { autenticarToken } = require("../middlewares/auth");

const router = express.Router();

// Atualizar status do candidato e notificar o aluno
router.patch(
  "/applications/:applicationId/status",
  autenticarToken,
  async (req, res) => {
    const { applicationId } = req.params;
    const { status_selecao } = req.body;
    try {
      const result = await pool.query(
        `UPDATE candidaturas SET status_selecao = $1 WHERE id = $2 RETURNING *`,
        [status_selecao, applicationId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Candidatura não encontrada." });
      }

      const candidatura = result.rows[0];

      const infoRes = await pool.query(
        `SELECT p.titulo, u.nome_completo AS orientador_nome
         FROM projetos p
         JOIN usuarios u ON u.id = p.autor_id
         WHERE p.id = $1`,
        [candidatura.projeto_id]
      );

      if (infoRes.rows.length > 0) {
        const { titulo, orientador_nome } = infoRes.rows[0];
        const foiSelecionado = status_selecao === "Selecionado";
        const notifTitulo = foiSelecionado
          ? "🎉 Você foi selecionado!"
          : "Atualização na sua inscrição";
        const notifMsg = foiSelecionado
          ? `${orientador_nome} selecionou você para a equipe do projeto "${titulo}".`
          : `Sua inscrição no projeto "${titulo}" foi marcada como "${status_selecao}" por ${orientador_nome}.`;

        await pool.query(
          `INSERT INTO notificacoes (usuario_id, titulo, mensagem) VALUES ($1, $2, $3)`,
          [candidatura.aluno_id, notifTitulo, notifMsg]
        );
      }

      res.json(candidatura);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.get("/students/:alunoId/applications", autenticarToken, async (req, res) => {
  const { alunoId } = req.params;
  try {
    const result = await pool.query(
      `SELECT 
         c.id,
         c.projeto_id,
         c.mensagem_motivacao,
         c.status_selecao,
         c.data_inscricao,
         p.titulo AS projeto_titulo,
         p.area_pesquisa,
         u.nome_completo AS orientador_nome
       FROM candidaturas c
       JOIN projetos p ON p.id = c.projeto_id
       JOIN usuarios u ON u.id = p.autor_id
       WHERE c.aluno_id = $1
       ORDER BY c.data_inscricao DESC`,
      [alunoId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/applications/:applicationId", autenticarToken, async (req, res) => {
  const { applicationId } = req.params;
  const { mensagem_motivacao } = req.body;

  if (!mensagem_motivacao || !mensagem_motivacao.trim()) {
    return res
      .status(400)
      .json({ error: "A mensagem de motivação é obrigatória." });
  }

  try {
    const result = await pool.query(
      `UPDATE candidaturas 
       SET mensagem_motivacao = $1 
       WHERE id = $2 
       RETURNING *`,
      [mensagem_motivacao.trim(), applicationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Inscrição não encontrada." });
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/applications/:applicationId", autenticarToken, async (req, res) => {
  const { applicationId } = req.params;
  try {
    const result = await pool.query(
      "DELETE FROM candidaturas WHERE id = $1 RETURNING id",
      [applicationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Inscrição não encontrada." });
    }

    res.json({ message: "Inscrição cancelada com sucesso!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;