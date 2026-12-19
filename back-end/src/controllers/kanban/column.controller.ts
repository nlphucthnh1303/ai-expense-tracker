import { Response } from 'express';
import { prisma } from '../../db';
import { AuthRequest } from '../../middleware/auth.middleware';

export const createColumn = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return; }

    const boardId = req.params.boardId as string;
    const { title, color } = req.body;

    if (!title) { res.status(400).json({ error: 'Column title is required' }); return; }

    const lastColumn = await prisma.column.findFirst({
      where: { boardId },
      orderBy: { order: 'desc' }
    });

    const column = await prisma.column.create({
      data: {
        boardId,
        title,
        order: (lastColumn?.order || 0) + 1,
        color: color || null
      }
    });

    await prisma.activity.create({
      data: { boardId, userId, action: `created column "${column.title}"` }
    });

    res.status(201).json({
      column: {
        id: column.id,
        board_id: column.boardId,
        title: column.title,
        order: column.order,
        color: column.color
      }
    });
  } catch (error) {
    console.error('Error creating column:', error);
    res.status(500).json({ error: 'Failed to create column' });
  }
};

export const updateColumn = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return; }

    const { boardId, columnId } = req.params as { boardId: string; columnId: string };
    const { title, color, order } = req.body;

    const updated = await prisma.column.update({
      where: { id: columnId },
      data: {
        ...(title !== undefined && { title }),
        ...(color !== undefined && { color }),
        ...(order !== undefined && { order: Number(order) })
      }
    });

    res.json({
      column: {
        id: updated.id,
        board_id: updated.boardId,
        title: updated.title,
        order: updated.order,
        color: updated.color
      }
    });
  } catch (error) {
    console.error('Error updating column:', error);
    res.status(500).json({ error: 'Failed to update column' });
  }
};

export const deleteColumn = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return; }

    const { boardId, columnId } = req.params as { boardId: string; columnId: string };

    const column = await prisma.column.findUnique({ where: { id: columnId } });
    if (column) {
      await prisma.column.delete({ where: { id: columnId } });
      await prisma.activity.create({
        data: { boardId, userId, action: `deleted column "${column.title}"` }
      });
    }

    res.json({ success: true, message: 'Column deleted successfully' });
  } catch (error) {
    console.error('Error deleting column:', error);
    res.status(500).json({ error: 'Failed to delete column' });
  }
};
