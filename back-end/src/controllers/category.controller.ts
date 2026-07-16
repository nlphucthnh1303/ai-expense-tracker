import { Request, Response } from 'express';
import { prisma } from '../db';
import { CategoryType } from '../generated/prisma/client';
import { AuthRequest } from '../middleware/auth.middleware';

export const getCategories = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const categories = await prisma.category.findMany({
      where: {
        OR: [
          { isDefault: true },
          { userId: userId }
        ]
      }
    });

    const formatted = categories.map(c => ({
      id: c.id,
      name: c.name,
      type: c.type.toLowerCase(),
      icon: c.icon,
      color: c.color,
      is_default: c.isDefault,
      userId: c.userId
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
};

export const createCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { name, type, icon, color } = req.body;
    const newCategory = await prisma.category.create({
      data: {
        name,
        type: (type as string).toUpperCase() as CategoryType,
        icon,
        color,
        userId,
        isDefault: false
      }
    });

    res.status(201).json({
      id: newCategory.id,
      name: newCategory.name,
      type: newCategory.type.toLowerCase(),
      icon: newCategory.icon,
      color: newCategory.color,
      is_default: newCategory.isDefault,
      userId: newCategory.userId
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create category' });
  }
};

export const updateCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, icon, color } = req.body;
    const updated = await prisma.category.update({
      where: { id: id as string },
      data: { name, icon, color }
    });
    
    res.json({
      id: updated.id,
      name: updated.name,
      type: updated.type.toLowerCase(),
      icon: updated.icon,
      color: updated.color,
      is_default: updated.isDefault,
      userId: updated.userId
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update category' });
  }
};

export const deleteCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await prisma.category.delete({ where: { id: id as string } });
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete category' });
  }
};
