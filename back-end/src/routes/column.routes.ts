import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  createColumn,
  updateColumn,
  deleteColumn
} from '../controllers/kanban/column.controller';

const router = Router({ mergeParams: true });

router.use(authenticate);

router.post('/', createColumn);
router.patch('/:columnId', updateColumn);
router.delete('/:columnId', deleteColumn);

export default router;
