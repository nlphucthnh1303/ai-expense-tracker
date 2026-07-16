import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  createNotification
} from '../controllers/notification.controller';

const router = Router();

router.use(authenticate);

router.get('/unread-count', getUnreadCount);
router.patch('/read-all', markAllAsRead);

router.get('/', getNotifications);
router.post('/', createNotification);
router.patch('/:id/read', markAsRead);

export default router;
