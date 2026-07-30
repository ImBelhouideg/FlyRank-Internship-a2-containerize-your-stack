const express = require('express');

// Routes only talk to the service. They never see the repository
// or know whether data lives in RAM or in Postgres.
function createTaskRouter(taskService) {
  const router = express.Router();

  router.get('/', async (req, res, next) => {
    try {
      res.json(await taskService.listTasks());
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const task = await taskService.getTask(req.params.id);
      if (!task) {
        return res.status(404).json({ error: `Task ${req.params.id} not found` });
      }
      res.json(task);
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const task = await taskService.addTask(req.body || {});
      res.status(201).json(task);
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', async (req, res, next) => {
    try {
      const task = await taskService.updateTask(req.params.id, req.body || {});
      res.json(task);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      await taskService.deleteTask(req.params.id);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = createTaskRouter;
