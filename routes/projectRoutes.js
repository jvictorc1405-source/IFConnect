const express = require("express");
const pool = require("../db");
const { autenticarToken } = require("../middlewares/auth");

const router = express.Router();

router.get("/", autenticarToken, async (req, res) => {
  const { origem, busca } = req.query;
  try {
    let query = `
      SELECT 
        p.id,
        p.autor_id,
        p.orientador_id,
        p.origem,
        p.titulo,
        p.area_pesquisa,
        p.problema,
        p.solucao_proposta,
        p.anexo_nome,
        p.modalidade,
        p.vagas_disponiveis,
        p.status,
        p.data_criacao,
        u.nome_completo AS autor_nome,
        o.nome_completo AS orientador_nome
      FROM projetos p
      JOIN usuarios u ON p.autor_id = u.id
      LEFT JOIN usuarios o ON p.orientador_id = o.id
      WHERE 1=1
    `;
    const params = [];
    if (origem) {
      params.push(origem);
      query += ` AND p.origem = $${params.length}`;
    }
    if (busca) {
      params.push(`%${busca}%`);
      query += ` AND (p.titulo ILIKE $${params.length} OR p.area_pesquisa ILIKE $${params.length} OR p.solucao_proposta ILIKE $${params.length})`;
    }
    query += " ORDER BY p.data_criacao DESC";

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", autenticarToken, async (req, res) => {
  const {
    autor_id,
    origem,
    titulo,
    area_pesquisa,
    problema,
    solucao_proposta,
    anexo_nome,
    anexo_conteudo,
    modalidade,
    vagas_disponiveis,
  } = req.body;

  if (!autor_id || !titulo || !area_pesquisa || !solucao_proposta) {
    return res
      .status(400)
      .json({ error: "Título, área de pesquisa e resumo são obrigatórios." });
  }

  try {
    const orientador_id = origem === "Docente" ? autor_id : null;
    const result = await pool.query(
      `INSERT INTO projetos (autor_id, orientador_id, origem, titulo, area_pesquisa, problema, solucao_proposta, anexo_nome, anexo_conteudo, modalidade, vagas_disponiveis)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id, autor_id, orientador_id, origem, titulo, area_pesquisa, problema, solucao_proposta, anexo_nome, modalidade, vagas_disponiveis, status, data_criacao`,
      [
        autor_id,
        orientador_id,
        origem,
        titulo.trim(),
        area_pesquisa.trim(),
        problema || solucao_proposta,
        solucao_proposta.trim(),
        anexo_nome || null,
        anexo_conteudo || null,
        modalidade || "PIBIC",
        vagas_disponiveis || 2,
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Buscar o conteúdo do documento anexado de um projeto
router.get("/:id/attachment", autenticarToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      "SELECT anexo_nome, anexo_conteudo FROM projetos WHERE id = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Projeto não encontrado." });
    }

    const { anexo_nome, anexo_conteudo } = result.rows[0];
    if (!anexo_conteudo) {
      return res
        .status(404)
        .json({ error: "Nenhum conteúdo de arquivo encontrado neste anexo." });
    }

    res.json({ anexo_nome, anexo_conteudo });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Editar uma ideia de aluno ou vaga de docente existente
router.put("/:id", autenticarToken, async (req, res) => {
  const { id } = req.params;
  const {
    titulo,
    area_pesquisa,
    problema,
    solucao_proposta,
    modalidade,
    vagas_disponiveis,
  } = req.body;

  if (!titulo || !area_pesquisa || !solucao_proposta) {
    return res
      .status(400)
      .json({ error: "Título, área de pesquisa e resumo são obrigatórios." });
  }

  try {
    const result = await pool.query(
      `UPDATE projetos 
       SET titulo = $1,
           area_pesquisa = $2,
           problema = $3,
           solucao_proposta = $4,
           modalidade = COALESCE($5, modalidade),
           vagas_disponiveis = COALESCE($6, vagas_disponiveis)
       WHERE id = $7
       RETURNING id, autor_id, orientador_id, origem, titulo, area_pesquisa, problema, solucao_proposta, anexo_nome, modalidade, vagas_disponiveis, status, data_criacao`,
      [
        titulo.trim(),
        area_pesquisa.trim(),
        (problema || solucao_proposta).trim(),
        solucao_proposta.trim(),
        modalidade || null,
        vagas_disponiveis || null,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Projeto não encontrado." });
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", autenticarToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      "DELETE FROM projetos WHERE id = $1 RETURNING id",
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Projeto não encontrado." });
    }
    res.json({ message: "Projeto excluído com sucesso!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Candidatar-se a um projeto
router.post("/:id/apply", autenticarToken, async (req, res) => {
  const { id } = req.params;
  const { aluno_id, mensagem_motivacao } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO candidaturas (projeto_id, aluno_id, mensagem_motivacao)
       VALUES ($1, $2, $3) RETURNING *`,
      [
        id,
        aluno_id,
        mensagem_motivacao || "Tenho interesse em participar desta pesquisa.",
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ error: "Você já se inscreveu neste projeto." });
  }
});

// Listar candidatos de um projeto
router.get("/:id/applications", autenticarToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT c.*, u.nome_completo, u.email_institucional, pa.curso, pa.nivel_ensino, pa.periodo_ou_ano, pa.disponibilidade_horas, pa.resumo_biografia, pa.link_lattes, pa.link_github_portfolio
       FROM candidaturas c
       JOIN usuarios u ON c.aluno_id = u.id
       LEFT JOIN perfis_aluno pa ON pa.usuario_id = u.id
       WHERE c.projeto_id = $1 ORDER BY c.data_inscricao DESC`,
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Avaliar proposta de aluno e notificar o autor da ideia
router.post("/:id/evaluate", autenticarToken, async (req, res) => {
  const { id } = req.params;
  const { avaliador_id, decisao, justificativa } = req.body;

  if (!justificativa || justificativa.trim().length < 5) {
    return res
      .status(400)
      .json({ error: "A justificativa técnica/pedagógica é obrigatória." });
  }

  try {
    const parecerRes = await pool.query(
      `INSERT INTO pareceres (projeto_id, avaliador_id, decisao, justificativa)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [id, avaliador_id, decisao, justificativa.trim()]
    );

    if (decisao === "Adotado") {
      await pool.query(
        `UPDATE projetos SET status = 'Adotado', orientador_id = $1 WHERE id = $2`,
        [avaliador_id, id]
      );
    } else {
      const novoStatus = decisao === "Inviavel" ? "Encerrado" : decisao;
      await pool.query(`UPDATE projetos SET status = $1 WHERE id = $2`, [
        novoStatus,
        id,
      ]);
    }

    const infoRes = await pool.query(
      `SELECT p.autor_id, p.titulo, u.nome_completo AS avaliador_nome
       FROM projetos p
       JOIN usuarios u ON u.id = $1
       WHERE p.id = $2`,
      [avaliador_id, id]
    );

    if (infoRes.rows.length > 0) {
      const { autor_id, titulo, avaliador_nome } = infoRes.rows[0];
      await pool.query(
        `INSERT INTO notificacoes (usuario_id, titulo, mensagem) VALUES ($1, $2, $3)`,
        [
          autor_id,
          `📋 Parecer recebido: ${decisao}`,
          `${avaliador_nome} avaliou sua ideia "${titulo}" como "${decisao}". Parecer: "${justificativa.trim()}"`,
        ]
      );
    }

    res.status(201).json(parecerRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Listar pareceres de um projeto
router.get("/:id/evaluations", autenticarToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT p.*, u.nome_completo AS avaliador_nome
       FROM pareceres p JOIN usuarios u ON p.avaliador_id = u.id
       WHERE p.projeto_id = $1 ORDER BY p.data_avaliacao DESC`,
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;