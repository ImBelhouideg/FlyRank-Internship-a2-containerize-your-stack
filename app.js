require('dotenv').config();
const express = require('express');
const createTaskService = require('./src/services/taskService');
const createTaskRouter = require('./src/routes/tasks');
const redis = require('./src/redis');
// This is the ONLY line that changes when you swap storage.
// STORAGE=memory   -> in-memory repository (data lost on restart, original A1)
// STORAGE=postgres -> Postgres repository (data persists, new in BE-04)
const repository =
  process.env.STORAGE === 'postgres'
    ? require('./src/repositories/taskRepository.postgres')
    : require('./src/repositories/taskRepository.memory');

const app = express();
app.use(express.json());

const taskService = createTaskService(repository);
app.use('/tasks', createTaskRouter(taskService));

// A1 Stage 1 endpoints
app.get('/', (req, res) => {
  res.json({ name: 'Task API', version: '1.0', endpoints: ['/tasks'] });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/redis-ping', async (req, res) => {
  try {
    const pong = await redis.ping();
    res.json({ redis: pong });
  } catch (err) {
    res.status(500).json({ error: 'Redis unreachable' });
  }
});


// Basic error handler so thrown errors (400/404 from the service) become JSON
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT} (storage: ${process.env.STORAGE || 'memory'})`);
});



