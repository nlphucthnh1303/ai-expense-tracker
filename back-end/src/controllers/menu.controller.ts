import { Response } from 'express';
import { prisma } from '../db';
import { AuthRequest } from '../middleware/auth.middleware';

const DEFAULT_MENU_ITEMS = [
    { id: 'menu-flowboard', title: 'Kanban Dashboard', path: '/', icon: 'LayoutDashboard', order: 1, isActive: true, parentId: null },
    { id: 'menu-tasks', title: 'Việc của tôi', path: '/my-tasks', icon: 'CheckSquare', order: 2, isActive: true, parentId: null },
    { id: 'menu-calendar', title: 'Lịch tiến độ', path: '/calendar', icon: 'Calendar', order: 3, isActive: true, parentId: null },
    { id: 'menu-team', title: 'Đội ngũ', path: '/team', icon: 'Users', order: 4, isActive: true, parentId: null },
    { id: 'menu-finance', title: 'Tổng quan tài chính', path: '/finance', icon: 'Wallet', order: 5, isActive: true, parentId: null },
    { id: 'menu-transactions', title: 'Giao dịch', path: '/finance/transactions', icon: 'CreditCard', order: 6, isActive: true, parentId: 'menu-finance' },
    { id: 'menu-categories', title: 'Danh mục tài chính', path: '/finance/categories', icon: 'Tag', order: 7, isActive: true, parentId: 'menu-finance' },
    { id: 'menu-budgets', title: 'Ngân sách', path: '/finance/budgets', icon: 'Target', order: 8, isActive: true, parentId: 'menu-finance' },
    { id: 'menu-habits', title: 'Thói quen cá nhân', path: '/habits', icon: 'Flame', order: 9, isActive: true, parentId: null },
    { id: 'menu-habits-list', title: 'Danh sách thói quen', path: '/habits/list', icon: 'ListChecks', order: 10, isActive: true, parentId: 'menu-habits' },
    { id: 'menu-habits-weekly', title: 'Ma trận tuần', path: '/habits/weekly', icon: 'CalendarDays', order: 11, isActive: true, parentId: 'menu-habits' },
    { id: 'menu-habits-stats', title: 'Thống kê & AI Coach', path: '/habits/stats', icon: 'BarChart2', order: 12, isActive: true, parentId: 'menu-habits' },
    { id: 'menu-settings', title: 'Cài đặt', path: '/settings', icon: 'Settings', order: 13, isActive: true, parentId: null }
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
                    title: item.title,
                    path: item.path,
                    icon: item.icon,
                    order: item.order,
                    isActive: item.isActive,
                    parentId: item.parentId ? (item.parentId.startsWith('menu-') ? null : item.parentId) : null,
                    userId
                }))
            });

            // Re-fetch parent to link parentId correctly
            const parent = await prisma.menuItem.findFirst({
                where: { userId, path: '/habits', parentId: null }
            });
            if (parent) {
                await prisma.menuItem.updateMany({
                    where: { userId, path: { in: ['/habits/list', '/habits/weekly', '/habits/stats', '/habits/insights'] } },
                    data: { parentId: parent.id }
                });
            }

            items = await prisma.menuItem.findMany({
                where: { userId },
                orderBy: { order: 'asc' }
            });
        } else {
            // Check if habit menu exists, if not create it for existing users
            const hasHabitMenu = items.some(i => i.path.startsWith('/habits'));
            if (!hasHabitMenu) {
                const parent = await prisma.menuItem.create({
                    data: {
                        title: 'Thói quen cá nhân',
                        path: '/habits',
                        icon: 'Flame',
                        order: 5,
                        isActive: true,
                        userId
                    }
                });
                await prisma.menuItem.createMany({
                    data: [
                        { title: 'Tổng quan thói quen', path: '/habits', icon: 'LayoutDashboard', order: 1, isActive: true, parentId: parent.id, userId },
                        { title: 'Danh sách thói quen', path: '/habits/list', icon: 'ListChecks', order: 2, isActive: true, parentId: parent.id, userId },
                        { title: 'Ma trận tuần', path: '/habits/weekly', icon: 'Calendar', order: 3, isActive: true, parentId: parent.id, userId },
                        { title: 'Thống kê & Báo cáo', path: '/habits/stats', icon: 'BarChart2', order: 4, isActive: true, parentId: parent.id, userId },
                        { title: 'AI Habit Coach', path: '/habits/insights', icon: 'Sparkles', order: 5, isActive: true, parentId: parent.id, userId }
                    ]
                });
                items = await prisma.menuItem.findMany({
                    where: { userId },
                    orderBy: { order: 'asc' }
                });
            }

            // Check if kanban menu exists, if not create it for existing users
            const hasKanbanMenu = items.some(i => i.path.startsWith('/kanban'));
            if (!hasKanbanMenu) {
                await prisma.menuItem.create({
                    data: {
                        title: 'Quản lý Kanban',
                        path: '/kanban/dashboard',
                        icon: 'FolderKanban',
                        order: 5,
                        isActive: true,
                        userId
                    }
                });
                items = await prisma.menuItem.findMany({
                    where: { userId },
                    orderBy: { order: 'asc' }
                });
            }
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
