// Business logic layer. It only knows the repository INTERFACE
// (getAll, getById, create, update, remove) — never which storage
// implements it. This file does not change when you swap storage.
// Error messages and status codes here match the A1 spec exactly.

function createTaskService(repository) {
  return {
    listTasks: () => repository.getAll(),

    getTask: (id) => repository.getById(id),

    addTask: (data) => {
      if (!data.title || typeof data.title !== 'string') {
        const err = new Error('title is required and must be a non-empty string');
        err.status = 400;
        throw err;
      }
      return repository.create({ title: data.title, done: !!data.done });
    },

    updateTask: async (id, data) => {
      if (data.title !== undefined && (!data.title || typeof data.title !== 'string')) {
        const err = new Error('title must be a non-empty string');
        err.status = 400;
        throw err;
      }
      const updated = await repository.update(id, data);
      if (!updated) {
        const err = new Error(`Task ${id} not found`);
        err.status = 404;
        throw err;
      }
      return updated;
    },

    deleteTask: async (id) => {
      const deleted = await repository.remove(id);
      if (!deleted) {
        const err = new Error(`Task ${id} not found`);
        err.status = 404;
        throw err;
      }
      return true;
    },
  };
}

module.exports = createTaskService;
