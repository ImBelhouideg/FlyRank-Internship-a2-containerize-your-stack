// Postgres implementation of the Task repository interface.
// Same four methods as taskRepository.memory.js, same input/output shapes.
// This is the file that proves "swap storage = swap one file":
// the service and routes never import this module directly by name,
// they just get whichever repository app.js hands them.

const pool = require('../db');

async function getAll() {
  const { rows } = await pool.query(
    'SELECT id, title, done FROM tasks ORDER BY id'
  );
  return rows;
}

async function getById(id) {
  const { rows } = await pool.query(
    'SELECT id, title, done FROM tasks WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}

async function create({ title, done = false }) {
  const { rows } = await pool.query(
    'INSERT INTO tasks (title, done) VALUES ($1, $2) RETURNING id, title, done',
    [title, done]
  );
  return rows[0];
}

async function update(id, { title, done }) {
  const existing = await getById(id);
  if (!existing) return null;

  const newTitle = title !== undefined ? title : existing.title;
  const newDone = done !== undefined ? done : existing.done;

  const { rows } = await pool.query(
    'UPDATE tasks SET title = $1, done = $2 WHERE id = $3 RETURNING id, title, done',
    [newTitle, newDone, id]
  );
  return rows[0];
}

async function remove(id) {
  const { rowCount } = await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
  return rowCount > 0;
}

module.exports = { getAll, getById, create, update, remove };
