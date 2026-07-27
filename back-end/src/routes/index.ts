import { Router } from 'express';
import authRoutes from './auth.routes';
import categoryRoutes from './category.routes';
import transactionRoutes from './transaction.routes';
import budgetRoutes from './budget.routes';
import insightRoutes from './insight.routes';
import dashboardRoutes from './dashboard.routes';
import notificationRoutes from './notification.routes';
import currencyRoutes from './currency.routes';
import preferenceRoutes from './preference.routes';
import menuRoutes from './menu.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/transactions', transactionRoutes);
router.use('/budgets', budgetRoutes);
router.use('/insights', insightRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/notifications', notificationRoutes);
router.use('/currencies', currencyRoutes);
router.use('/user/preferences', preferenceRoutes);
router.use('/menu', menuRoutes);

export default router;
