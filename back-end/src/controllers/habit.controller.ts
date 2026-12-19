import { Response } from 'express';
import { prisma } from '../db';
import { AuthRequest } from '../middleware/auth.middleware';

const formatHabit = (h: any) => ({
  _id: h.id,
  id: h.id,
  userId: h.userId,
  name: h.name,
  description: h.description || '',
  category: h.category,
  frequency: h.frequency,
  targetDays: h.targetDays,
  color: h.color,
  icon: h.icon,
  isArchived: h.isArchived,
  order: h.order,
  createdAt: h.createdAt.toISOString(),
  updatedAt: h.updatedAt.toISOString(),
});

export const getHabits = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const archived = req.query.archived;
    const includeArchived = req.query.includeArchived === 'true';

    const archiveFilter =
      archived === 'true'
        ? { isArchived: true }
        : archived === 'false'
          ? { isArchived: false }
          : includeArchived
            ? {}
            : { isArchived: false };

    const habits = await prisma.habit.findMany({
      where: {
        userId,
        ...archiveFilter,
      },
      orderBy: [
        { order: 'asc' },
        { createdAt: 'asc' },
      ],
    });

    res.json(habits.map(formatHabit));
  } catch (error) {
    console.error('getHabits error:', error);
    res.status(500).json({ error: 'Failed to fetch habits' });
  }
};

export const createHabit = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { name, description, category, frequency, targetDays, color, icon } = req.body;

    const count = await prisma.habit.count({ where: { userId } });

    const newHabit = await prisma.habit.create({
      data: {
        name,
        description: description || '',
        category: category || 'Other',
        frequency: frequency || 'daily',
        targetDays: typeof targetDays === 'number' ? targetDays : 7,
        color: color || '#6366f1',
        icon: icon || '🎯',
        order: count,
        userId,
      },
    });

    res.status(201).json(formatHabit(newHabit));
  } catch (error) {
    console.error('createHabit error:', error);
    res.status(500).json({ error: 'Failed to create habit' });
  }
};

export const updateHabit = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const habitId = req.params.id as string;
    const { name, description, category, frequency, targetDays, color, icon, order, isArchived } = req.body;

    const existing = await prisma.habit.findFirst({
      where: { id: habitId, userId }
    });
    if (!existing) {
      res.status(404).json({ error: 'Habit not found' });
      return;
    }

    const updated = await prisma.habit.update({
      where: { id: habitId },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(category !== undefined && { category }),
        ...(frequency !== undefined && { frequency }),
        ...(targetDays !== undefined && { targetDays }),
        ...(color !== undefined && { color }),
        ...(icon !== undefined && { icon }),
        ...(order !== undefined && { order }),
        ...(isArchived !== undefined && { isArchived }),
      },
    });

    res.json(formatHabit(updated));
  } catch (error) {
    console.error('updateHabit error:', error);
    res.status(500).json({ error: 'Failed to update habit' });
  }
};

export const archiveHabit = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const habitId = req.params.id as string;

    const habit = await prisma.habit.findUnique({ where: { id: habitId } });
    if (!habit || habit.userId !== userId) {
      res.status(404).json({ error: 'Habit not found' });
      return;
    }

    const updated = await prisma.habit.update({
      where: { id: habitId },
      data: { isArchived: !habit.isArchived },
    });

    res.json(formatHabit(updated));
  } catch (error) {
    console.error('archiveHabit error:', error);
    res.status(500).json({ error: 'Failed to archive habit' });
  }
};

export const deleteHabit = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const habitId = req.params.id as string;

    await prisma.habit.deleteMany({
      where: { id: habitId, userId },
    });

    res.json({ message: 'Deleted' });
  } catch (error) {
    console.error('deleteHabit error:', error);
    res.status(500).json({ error: 'Failed to delete habit' });
  }
};
