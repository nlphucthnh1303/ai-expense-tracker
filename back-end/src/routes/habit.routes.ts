import { Router } from 'express';
import {
  getHabits,
  createHabit,
  updateHabit,
  archiveHabit,
  deleteHabit,
} from '../controllers/habit.controller';
import {
  getWeeklyReport,
  getSuggestions,
  getRecoveryPlan,
  chatWithAi,
  getMorningMotivation,
} from '../controllers/habitAi.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

// Habits CRUD
router.get('/', getHabits);
router.post('/', createHabit);
router.put('/:id/archive', archiveHabit);
router.put('/:id', updateHabit);
router.delete('/:id', deleteHabit);

// Mounted at /api/ai in routes/index.ts.
router.post('/weekly-report', getWeeklyReport);
router.post('/suggest-habits', getSuggestions);
router.post('/recovery-plan', getRecoveryPlan);
router.post('/chat', chatWithAi);
router.get('/morning', getMorningMotivation);

export default router;
