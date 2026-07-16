import { Router } from 'express';
import { createBudget, getBudgets, updateBudget, deleteBudget, analyzeBudgets } from '../controllers/budget.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getBudgets);
router.post('/', createBudget);
router.post('/analyze', analyzeBudgets);
router.put('/:id', updateBudget);
router.delete('/:id', deleteBudget);

export default router;
