-- Criação dos tipos enumerados
CREATE TYPE enum_tipo_perfil AS ENUM ('Aluno', 'Docente', 'Tecnico-Administrativo');
CREATE TYPE enum_nivel_ensino AS ENUM ('Integrado', 'Subsequente', 'Graduacao', 'Pos');
CREATE TYPE enum_categoria_habilidade AS ENUM ('Tecnica', 'Area do Conhecimento');
CREATE TYPE enum_origem_projeto AS ENUM ('Aluno', 'Docente');
CREATE TYPE enum_modalidade_projeto AS ENUM ('PIBIC', 'PIBITI', 'PIBEX', 'Voluntario', 'Outro');
CREATE TYPE enum_status_projeto AS ENUM ('Aberto', 'Em Analise', 'Adotado', 'Necessita Ajustes', 'Encerrado');
CREATE TYPE enum_status_selecao AS ENUM ('Pendente', 'Selecionado', 'Nao Selecionado');
CREATE TYPE enum_decisao_parecer AS ENUM ('Adotado', 'Necessita Ajustes', 'Inviavel');

CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    nome_completo VARCHAR(150) NOT NULL,
    email_institucional VARCHAR(150) UNIQUE NOT NULL,
    senha VARCHAR(255) NOT NULL,
    tipo_perfil enum_tipo_perfil NOT NULL,
    campus VARCHAR(100) NOT NULL DEFAULT 'IFMA Campus Timon',
    data_cadastro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE perfis_aluno (
    usuario_id INT PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
    curso VARCHAR(120) NOT NULL,
    nivel_ensino enum_nivel_ensino NOT NULL,
    periodo_ou_ano VARCHAR(30) NOT NULL,
    disponibilidade_horas INT NOT NULL,
    resumo_biografia TEXT,
    link_lattes VARCHAR(255),
    link_github_portfolio VARCHAR(255)
);

CREATE TABLE habilidades (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) UNIQUE NOT NULL,
    categoria enum_categoria_habilidade NOT NULL
);

CREATE TABLE usuario_habilidades (
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    habilidade_id INT NOT NULL REFERENCES habilidades(id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, habilidade_id)
);

CREATE TABLE projetos (
    id SERIAL PRIMARY KEY,
    autor_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    orientador_id INT REFERENCES usuarios(id) ON DELETE SET NULL,
    origem enum_origem_projeto NOT NULL,
    titulo VARCHAR(200) NOT NULL,
    area_pesquisa VARCHAR(100) NOT NULL,
    problema TEXT NOT NULL,
    solucao_proposta TEXT NOT NULL,
    recursos_necessarios TEXT,
    anexo_nome VARCHAR(255),
    modalidade enum_modalidade_projeto NOT NULL DEFAULT 'PIBIC',
    vagas_disponiveis INT DEFAULT 2,
    status enum_status_projeto DEFAULT 'Aberto',
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE candidaturas (
    id SERIAL PRIMARY KEY,
    projeto_id INT NOT NULL REFERENCES projetos(id) ON DELETE CASCADE,
    aluno_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    mensagem_motivacao TEXT,
    status_selecao enum_status_selecao DEFAULT 'Pendente',
    data_inscricao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (projeto_id, aluno_id)
);

CREATE TABLE pareceres (
    id SERIAL PRIMARY KEY,
    projeto_id INT NOT NULL REFERENCES projetos(id) ON DELETE CASCADE,
    avaliador_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    decisao enum_decisao_parecer NOT NULL,
    justificativa TEXT NOT NULL,
    data_avaliacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO usuarios (nome_completo, email_institucional, senha, tipo_perfil, campus) VALUES
('Prof. Abilio S. Coelho', 'abilio.coelho@ifma.edu.br', '123456', 'Docente', 'IFMA Campus Timon'),
('João Victor C. Sousa', 'joao.sousa@acad.ifma.edu.br', '123456', 'Aluno', 'IFMA Campus Timon'),
('Pedro Henrique O. de Moura', 'pedro.moura@acad.ifma.edu.br', '123456', 'Aluno', 'IFMA Campus Timon');

INSERT INTO perfis_aluno (usuario_id, curso, nivel_ensino, periodo_ou_ano, disponibilidade_horas, resumo_biografia, link_lattes, link_github_portfolio) VALUES
(2, 'Sistemas para Internet', 'Graduacao', '4º Período', 12, 'Desenvolvedor focado em Front-End e UI/UX. Autor das ideias IFConnect e Recovery Potion.', 'http://lattes.cnpq.br/joaovictor', 'https://github.com/joaovictor'),
(3, 'Sistemas para Internet', 'Graduacao', '4º Período', 10, 'Interessado em Engenharia de Software e Arquitetura de Aplicações.', 'http://lattes.cnpq.br/pedrohenrique', 'https://github.com/pedrohm');

INSERT INTO habilidades (nome, categoria) VALUES
('FrontEnd', 'Tecnica'), ('UI/UX', 'Tecnica'), ('FullStack', 'Tecnica'), ('Python', 'Tecnica'), ('Robótica', 'Area do Conhecimento'), ('Engenharia de Software', 'Area do Conhecimento');

INSERT INTO usuario_habilidades (usuario_id, habilidade_id) VALUES
(1, 3), (1, 6), (2, 1), (2, 2), (3, 4);

INSERT INTO projetos (autor_id, orientador_id, origem, titulo, area_pesquisa, problema, solucao_proposta, modalidade, vagas_disponiveis, status) VALUES
(1, 1, 'Docente', 'EstudaJunto — Rede de Monitoria e Grupos de Estudo Escolares', 'Engenharia de Software', 'Dificuldade de organização de grupos de estudo entre alunos.', 'Desenvolvimento de um app mobile para organização de grupos de estudo.', 'PIBIC', 3, 'Aberto'),
(1, 1, 'Docente', 'Robótica no IFMA', 'Robótica e Automação', 'Necessidade de equipe para competições tecnológicas.', 'Busca de voluntários para construção de robôs para competições representando o IFMA Campus Timon.', 'Voluntario', 4, 'Aberto'),
(3, NULL, 'Aluno', 'IFConnect', 'Sistemas de Informação', 'Falta de conexão entre ideias de alunos e orientadores.', 'Uma plataforma estilo rede social que busca conectar ideias de alunos a professores que se interessem em orientá-los.', 'PIBITI', 1, 'Aberto'),
(2, NULL, 'Aluno', 'Recovery Potion', 'Jogos Digitais e Saúde', 'Falta de engajamento em hábitos saudáveis.', 'Um aplicativo de controle de hábitos que funciona com sistema de recompensas de um jogo RPG.', 'PIBEX', 1, 'Aberto');
