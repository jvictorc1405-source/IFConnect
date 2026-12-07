const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'ifconnect',
  password: 'sua_senha_postgres',
  port: 5432,
});

module.exports = pool;
