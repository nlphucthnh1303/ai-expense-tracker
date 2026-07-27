import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
    getMenuItems,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem,
    reorderMenuItems,
    resetDefaultMenuItems
} from '../controllers/menu.controller';

const router = Router();

router.use(authenticate);

router.get('/', getMenuItems);
router.post('/', createMenuItem);
router.post('/reset', resetDefaultMenuItems);
router.put('/reorder', reorderMenuItems);
router.put('/:id', updateMenuItem);
router.delete('/:id', deleteMenuItem);

export default router;
