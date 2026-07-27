import { Router } from 'express';
import { CurrencyController } from '../controllers/currency.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Apply auth middleware to protect these routes
router.use(authenticate);

router.get('/', CurrencyController.getCurrencies);
router.get('/base', CurrencyController.getBaseCurrency);

export default router;
