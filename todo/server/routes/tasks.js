import { Router } from 'express';
import { createTasksController } from '../controllers/tasks.js';

export function tasksRoutes(tasks, session) {
  const router = Router();
  const controller = createTasksController(tasks);
  router.use(session.require);
  router.route('/').get(controller.list).post(controller.create);
  router.route('/:id').get(controller.read).patch(controller.update).delete(controller.remove);
  return router;
}
