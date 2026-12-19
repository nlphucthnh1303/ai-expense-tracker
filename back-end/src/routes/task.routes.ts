import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  getTasks,
  createTask,
  updateTask,
  moveTask,
  deleteTask
} from '../controllers/kanban/task.controller';

const router = Router({ mergeParams: true });

router.use(authenticate);

router.get('/', getTasks);
router.post('/', createTask);
router.patch('/:taskId', updateTask);
router.patch('/:taskId/move', moveTask);
router.delete('/:taskId', deleteTask);

export default router;
