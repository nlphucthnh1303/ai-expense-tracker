import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  getBoards,
  createBoard,
  getBoardDetail,
  updateBoard,
  deleteBoard,
  getBoardActivities,
  addBoardMember,
  removeBoardMember
} from '../controllers/kanban/board.controller';

const router = Router();

router.use(authenticate);

router.get('/', getBoards);
router.post('/', createBoard);
router.get('/:id', getBoardDetail);
router.patch('/:id', updateBoard);
router.delete('/:id', deleteBoard);
router.get('/:id/activity', getBoardActivities);
router.post('/:id/members', addBoardMember);
router.delete('/:id/members/:memberUserId', removeBoardMember);

export default router;
