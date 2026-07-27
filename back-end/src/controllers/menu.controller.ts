import { Response } from 'express';
import { prisma } from '../db';
import { AuthRequest } from '../middleware/auth.middleware';

const DEFAULT_MENU_ITEMS = [
    { title: 'Tổng quan', path: '/', icon: 'LayoutDashboard', order: 1, isActive: true, parentId: null },
    { title: 'Giao dịch', path: '/transactions', icon: 'ArrowLeftRight', order: 2, isActive: true, parentId: null },
    { title: 'Danh mục', path: '/categories', icon: 'Folder', order: 3, isActive: true, parentId: null },
    { title: 'Ngân sách', path: '/budgets', icon: 'Target', order: 4, isActive: true, parentId: null },
    { title: 'Phân tích AI', path: '/insights', icon: 'Sparkles', order: 5, isActive: true, parentId: null },
    { title: 'Cài đặt', path: '/settings', icon: 'Settings', order: 6, isActive: true, parentId: null }
];

export const getMenuItems = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }

        let items = await prisma.menuItem.findMany({
            where: { userId },
            orderBy: { order: 'asc' }
        });

        // Seed defaults if user doesn't have menu items yet
        if (items.length === 0) {
            await prisma.menuItem.createMany({
                data: DEFAULT_MENU_ITEMS.map(item => ({
                    ...item,
                    userId
                }))
            });

            items = await prisma.menuItem.findMany({
                where: { userId },
                orderBy: { order: 'asc' }
            });
        }

        res.json(items);
    } catch (error) {
        console.error('Error fetching menu items:', error);
        res.status(500).json({ error: 'Failed to fetch menu items' });
    }
};

export const createMenuItem = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }

        const { title, path, icon, order, isActive, parentId } = req.body;

        if (!title || !path) {
            res.status(400).json({ error: 'Title and path are required' });
            return;
        }

        // Determine default order if not provided
        let itemOrder = order;
        if (itemOrder === undefined || itemOrder === null) {
            const lastItem = await prisma.menuItem.findFirst({
                where: { userId, parentId: parentId || null },
                orderBy: { order: 'desc' }
            });
            itemOrder = (lastItem?.order || 0) + 1;
        }

        const newItem = await prisma.menuItem.create({
            data: {
                title,
                path,
                icon: icon || 'Folder',
                order: Number(itemOrder),
                isActive: isActive !== undefined ? Boolean(isActive) : true,
                parentId: parentId ? (parentId as string) : null,
                userId
            }
        });

        res.status(201).json(newItem);
    } catch (error) {
        console.error('Error creating menu item:', error);
        res.status(500).json({ error: 'Failed to create menu item' });
    }
};

export const updateMenuItem = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }

        const { id } = req.params;
        const { title, path, icon, order, isActive, parentId } = req.body;

        const existing = await prisma.menuItem.findFirst({
            where: { id: id as string, userId }
        });

        if (!existing) {
            res.status(404).json({ error: 'Menu item not found' });
            return;
        }

        // Prevent setting parentId to itself
        if (parentId && parentId === id) {
            res.status(400).json({ error: 'Menu item cannot be its own parent' });
            return;
        }

        const updated = await prisma.menuItem.update({
            where: { id: id as string },
            data: {
                ...(title !== undefined && { title }),
                ...(path !== undefined && { path }),
                ...(icon !== undefined && { icon }),
                ...(order !== undefined && { order: Number(order) }),
                ...(isActive !== undefined && { isActive: Boolean(isActive) }),
                ...(parentId !== undefined && { parentId: parentId ? (parentId as string) : null })
            }
        });

        res.json(updated);
    } catch (error) {
        console.error('Error updating menu item:', error);
        res.status(500).json({ error: 'Failed to update menu item' });
    }
};

export const deleteMenuItem = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }

        const { id } = req.params;

        const existing = await prisma.menuItem.findFirst({
            where: { id: id as string, userId }
        });

        if (!existing) {
            res.status(404).json({ error: 'Menu item not found' });
            return;
        }

        await prisma.menuItem.delete({
            where: { id: id as string }
        });

        res.json({ message: 'Menu item deleted successfully' });
    } catch (error) {
        console.error('Error deleting menu item:', error);
        res.status(500).json({ error: 'Failed to delete menu item' });
    }
};

export const reorderMenuItems = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }

        const { items } = req.body as { items: Array<{ id: string; order: number; parentId?: string | null }> };
        if (!Array.isArray(items)) {
            res.status(400).json({ error: 'Items array is required' });
            return;
        }

        // Perform updates in a transaction
        await prisma.$transaction(
            items.map(item =>
                prisma.menuItem.updateMany({
                    where: { id: item.id, userId },
                    data: {
                        order: item.order,
                        ...(item.parentId !== undefined && { parentId: item.parentId ? item.parentId : null })
                    }
                })
            )
        );

        const updatedList = await prisma.menuItem.findMany({
            where: { userId },
            orderBy: { order: 'asc' }
        });

        res.json(updatedList);
    } catch (error) {
        console.error('Error reordering menu items:', error);
        res.status(500).json({ error: 'Failed to reorder menu items' });
    }
};

export const resetDefaultMenuItems = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }

        await prisma.menuItem.deleteMany({
            where: { userId }
        });

        await prisma.menuItem.createMany({
            data: DEFAULT_MENU_ITEMS.map(item => ({
                ...item,
                userId
            }))
        });

        const items = await prisma.menuItem.findMany({
            where: { userId },
            orderBy: { order: 'asc' }
        });

        res.json(items);
    } catch (error) {
        console.error('Error resetting menu items:', error);
        res.status(500).json({ error: 'Failed to reset menu items' });
    }
};
