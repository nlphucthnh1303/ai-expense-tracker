import { Router } from 'express';
import { generateInsight, getInsights, deleteInsight } from '../controllers/insight.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getInsights);
router.post('/generate', generateInsight);
router.delete('/:id', deleteInsight);

export default router;
