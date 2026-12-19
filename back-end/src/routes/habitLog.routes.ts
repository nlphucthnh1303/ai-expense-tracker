import { Router } from 'express';
import {
  logHabit,
  unlogHabit,
  getTodayLogs,
  getRangeLogs,
  getHeatmap,
  getStats,
  getHabitStats,
} from '../controllers/habitLog.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/', logHabit);
router.delete('/', unlogHabit);
router.get('/today', getTodayLogs);
router.get('/range', getRangeLogs);
router.get('/heatmap', getHeatmap);
router.get('/stats', getStats);
router.get('/stats/:id', getHabitStats);

export default router;
