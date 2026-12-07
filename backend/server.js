const express = require("express");
const cors = require("cors");
const pool = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

app.post("/auth/register", async (req, res) => {
  const { nome_completo, email_institucional, senha, campus } = req.body;
  try {
    const isAluno = email_institucional.includes("@acad.");
    const tipo_perfil = isAluno ? "Aluno" : "Docente";

    const result = await pool.query(
      `INSERT INTO usuarios (nome_completo, email_institucional, senha, tipo_perfil, campus)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, nome_completo, email_institucional, tipo_perfil, campus`,
      [
        nome_completo,
        email_institucional,
        senha,
        tipo_perfil,
        campus || "IFMA Campus Timon",
      ],
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res
      .status(400)
      .json({
        error: "Erro ao cadastrar usuário. Verifique se o e-mail já existe.",
      });
  }
});

app.post("/auth/login", async (req, res) => {
  const { email_institucional, senha } = req.body;
  try {
    const result = await pool.query(
      `SELECT id, nome_completo, email_institucional, tipo_perfil, campus 
       FROM usuarios WHERE email_institucional = $1 AND senha = $2`,
      [email_institucional, senha],
    );
    if (result.rows.length === 0) {
      return res
        .status(401)
        .json({ error: "Matrícula/e-mail ou senha inválidos." });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/profiles/student/:userId", async (req, res) => {
  const { userId } = req.params;
  try {
    const userRes = await pool.query(
      "SELECT id, nome_completo, email_institucional, campus FROM usuarios WHERE id = $1",
      [userId],
    );
    const currRes = await pool.query(
      "SELECT * FROM perfis_aluno WHERE usuario_id = $1",
      [userId],
    );
    const habRes = await pool.query(
      `SELECT h.id, h.nome, h.categoria FROM habilidades h
       JOIN usuario_habilidades uh ON uh.habilidade_id = h.id WHERE uh.usuario_id = $1`,
      [userId],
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

app.put("/profiles/student/curriculum/:userId", async (req, res) => {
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
      ],
    );

    if (Array.isArray(habilidades)) {
      await pool.query(
        "DELETE FROM usuario_habilidades WHERE usuario_id = $1",
        [userId],
      );
      for (const nomeHab of habilidades) {
        const clean = nomeHab.trim();
        if (!clean) continue;
        const habInsert = await pool.query(
          `INSERT INTO habilidades (nome, categoria) VALUES ($1, 'Tecnica')
           ON CONFLICT (nome) DO UPDATE SET nome = EXCLUDED.nome RETURNING id`,
          [clean],
        );
        await pool.query(
          "INSERT INTO usuario_habilidades (usuario_id, habilidade_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
          [userId, habInsert.rows[0].id],
        );
      }
    }
    res.json({ message: "Mini-Lattes atualizado com sucesso!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/projects", async (req, res) => {
  const { origem, busca } = req.query;
  try {
    let query = `
      SELECT p.*, u.nome_completo AS autor_nome, o.nome_completo AS orientador_nome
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

app.post("/projects", async (req, res) => {
  const {
    autor_id,
    origem,
    titulo,
    area_pesquisa,
    problema,
    solucao_proposta,
    anexo_nome,
    modalidade,
    vagas_disponiveis,
  } = req.body;
  try {
    const orientador_id = origem === "Docente" ? autor_id : null;
    const result = await pool.query(
      `INSERT INTO projetos (autor_id, orientador_id, origem, titulo, area_pesquisa, problema, solucao_proposta, anexo_nome, modalidade, vagas_disponiveis)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [
        autor_id,
        orientador_id,
        origem,
        titulo,
        area_pesquisa,
        problema || solucao_proposta,
        solucao_proposta,
        anexo_nome || null,
        modalidade || "PIBIC",
        vagas_disponiveis || 2,
      ],
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/projects/:id/apply", async (req, res) => {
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
      ],
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ error: "Você já se inscreveu neste projeto." });
  }
});

app.get("/projects/:id/applications", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT c.*, u.nome_completo, u.email_institucional, pa.curso, pa.nivel_ensino, pa.periodo_ou_ano, pa.disponibilidade_horas, pa.resumo_biografia, pa.link_lattes, pa.link_github_portfolio
       FROM candidaturas c
       JOIN usuarios u ON c.aluno_id = u.id
       LEFT JOIN perfis_aluno pa ON pa.usuario_id = u.id
       WHERE c.projeto_id = $1 ORDER BY c.data_inscricao DESC`,
      [id],
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch("/applications/:applicationId/status", async (req, res) => {
  const { applicationId } = req.params;
  const { status_selecao } = req.body;
  try {
    const result = await pool.query(
      `UPDATE candidaturas SET status_selecao = $1 WHERE id = $2 RETURNING *`,
      [status_selecao, applicationId],
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/projects/:id/evaluate", async (req, res) => {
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
      [id, avaliador_id, decisao, justificativa],
    );

    if (decisao === "Adotado") {
      await pool.query(
        `UPDATE projetos SET status = 'Adotado', orientador_id = $1 WHERE id = $2`,
        [avaliador_id, id],
      );
    } else {
      await pool.query(`UPDATE projetos SET status = $1 WHERE id = $2`, [
        decisao,
        id,
      ]);
    }

    res.status(201).json(parecerRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/projects/:id/evaluations", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT p.*, u.nome_completo AS avaliador_nome
       FROM pareceres p JOIN usuarios u ON p.avaliador_id = u.id
       WHERE p.projeto_id = $1 ORDER BY p.data_avaliacao DESC`,
      [id],
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => console.log("Servidor IFConnect rodando na porta 3000"));
