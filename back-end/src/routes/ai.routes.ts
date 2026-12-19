import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  generateTasks,
  breakdownTask,
  boardSummary
} from '../controllers/kanban/ai.controller';

const router = Router({ mergeParams: true });

router.use(authenticate);

router.post('/generate-tasks', generateTasks);
router.post('/breakdown', breakdownTask);
router.post('/summary', boardSummary);

export default router;
