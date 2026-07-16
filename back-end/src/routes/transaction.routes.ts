import { Router } from 'express';
import { createTransaction, getTransactions, updateTransaction, deleteTransaction, analyzeTransactions } from '../controllers/transaction.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getTransactions);
router.post('/', createTransaction);
router.post('/analyze', analyzeTransactions);
router.put('/:id', updateTransaction);
router.delete('/:id', deleteTransaction);

export default router;
