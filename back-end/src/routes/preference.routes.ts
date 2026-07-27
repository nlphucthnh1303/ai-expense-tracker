import { Router } from 'express';
import { PreferenceController } from '../controllers/preference.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', PreferenceController.getPreferences);
router.patch('/currency', PreferenceController.updateCurrencyPreference);

export default router;
