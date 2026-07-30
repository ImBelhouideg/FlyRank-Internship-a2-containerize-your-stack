const { Pool } = require('pg');

// A single shared connection pool, built from the DATABASE_URL in .env.
// Example: postgres://user:password@localhost:5432/mini_backend
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

module.exports = pool;
