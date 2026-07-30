// In-memory implementation of the Task repository interface — this is your
// original A1 storage. Data lives only in this process's RAM: it disappears
// on every restart (that was the point of A1's "mortality experiment").

let tasks = [
  { id: 1, title: 'Buy milk', done: false },
  { id: 2, title: 'Write report', done: false },
  { id: 3, title: 'Walk the dog', done: true },
];
let nextId = 4;

async function getAll() {
  return tasks;
}

async function getById(id) {
  return tasks.find((t) => t.id === Number(id)) || null;
}

async function create({ title, done = false }) {
  const task = { id: nextId++, title, done };
  tasks.push(task);
  return task;
}

async function update(id, { title, done }) {
  const task = await getById(id);
  if (!task) return null;
  if (title !== undefined) task.title = title;
  if (done !== undefined) task.done = done;
  return task;
}

async function remove(id) {
  const before = tasks.length;
  tasks = tasks.filter((t) => t.id !== Number(id));
  return tasks.length < before;
}

module.exports = { getAll, getById, create, update, remove };
