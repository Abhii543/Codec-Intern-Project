import { ApiError } from '../errors.js';
import { validateId, validateListQuery, validateTask } from '../validation.js';

const notFound = () => new ApiError(404, 'TASK_NOT_FOUND', 'This task could not be found.');

function publicTask({ _id, title, description, status, dueDate, createdAt, updatedAt }) {
  return { id: String(_id), title, description, status, dueDate, createdAt, updatedAt };
}

export function createTasksController(tasks) {
  return {
    async list(req, res) {
      const options = validateListQuery(req.query);
      const result = await tasks.list(req.userId, options);
      res.json({ ...result, tasks: result.tasks.map(publicTask) });
    },
    async create(req, res) {
      const changes = validateTask(req.body, true);
      const task = await tasks.insert(req.userId, changes);
      res.location(`/api/tasks/${task._id}`).status(201).json({ task: publicTask(task) });
    },
    async read(req, res) {
      const task = await tasks.find(req.userId, validateId(req.params.id));
      if (!task) throw notFound();
      res.json({ task: publicTask(task) });
    },
    async update(req, res) {
      const id = validateId(req.params.id);
      const changes = validateTask(req.body);
      const task = await tasks.update(req.userId, id, changes);
      if (!task) throw notFound();
      res.json({ task: publicTask(task) });
    },
    async remove(req, res) {
      const result = await tasks.remove(req.userId, validateId(req.params.id));
      if (!result.deletedCount) throw notFound();
      res.status(204).end();
    },
  };
}
