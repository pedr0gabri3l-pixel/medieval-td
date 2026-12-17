-- Banco de dados (D1) do servidor do Primal TD.
-- Rode uma vez para criar as tabelas:
--   npx wrangler d1 execute primal-td --remote --file=schema.sql

-- Um jogador = um computador/perfil que abriu o jogo pelo menos uma vez.
-- O jogo cria um código aleatório (id) na primeira vez que abre. Não há e-mail nem senha.
CREATE TABLE IF NOT EXISTS jogadores (
  id            TEXT PRIMARY KEY,
  apelido       TEXT,
  busca         TEXT NOT NULL DEFAULT '',  -- apelido + id em minúsculas e sem acento, para a busca
  criado_em     TEXT NOT NULL,             -- data e hora (ISO, UTC) da primeira abertura
  primeiro_dia  TEXT NOT NULL,             -- dia (fuso de São Paulo) da primeira abertura
  ultimo_acesso TEXT NOT NULL,             -- data e hora (ISO, UTC) da última abertura
  ultimo_dia    TEXT NOT NULL,             -- dia (São Paulo) da última abertura
  restaurado_dia TEXT,                     -- dia em que um administrador restaurou a conta
  status        TEXT NOT NULL DEFAULT 'ativo',  -- 'ativo' ou 'banido' ("saiu" é calculado)
  motivo_status TEXT,
  versao        TEXT
);
CREATE INDEX IF NOT EXISTS jogadores_criado ON jogadores(criado_em);

-- Uma linha por jogador por dia em que ele abriu o jogo (sem repetir).
-- Guarda só a localização aproximada (2 casas decimais, ~1 km), tirada do endereço de internet.
CREATE TABLE IF NOT EXISTS aberturas (
  usuario_id TEXT NOT NULL,
  dia        TEXT NOT NULL,
  lat        REAL,
  lng        REAL,
  cidade     TEXT,
  pais       TEXT,
  PRIMARY KEY (usuario_id, dia)
);
CREATE INDEX IF NOT EXISTS aberturas_dia ON aberturas(dia);

-- Registro de cada ação recebida do Painel Primata.
CREATE TABLE IF NOT EXISTS acoes_log (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  data      TEXT NOT NULL,
  tipo      TEXT NOT NULL,
  alvo_id   TEXT,
  alvo      TEXT,
  motivo    TEXT,
  resultado TEXT NOT NULL
);
