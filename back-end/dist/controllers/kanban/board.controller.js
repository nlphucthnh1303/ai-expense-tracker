"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeBoardMember = exports.addBoardMember = exports.getBoardActivities = exports.deleteBoard = exports.updateBoard = exports.getBoardDetail = exports.createBoard = exports.getBoards = void 0;
const db_1 = require("../../db");
const getBoards = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const boards = await db_1.prisma.board.findMany({
            where: {
                OR: [
                    { ownerId: userId },
                    { members: { some: { userId } } }
                ]
            },
            include: {
                _count: {
                    select: { tasks: true, members: true }
                }
            },
            orderBy: { updatedAt: 'desc' }
        });
        const formatted = boards.map(b => ({
            id: b.id,
            title: b.title,
            description: b.description,
            color: b.color || '#2f8159',
            is_owner: b.ownerId === userId,
            task_count: b._count.tasks,
            member_count: b._count.members + 1,
            updated_at: b.updatedAt.toISOString(),
            created_at: b.createdAt.toISOString()
        }));
        res.json({ boards: formatted });
    }
    catch (error) {
        console.error('Error fetching boards:', error);
        res.status(500).json({ error: 'Failed to fetch boards' });
    }
};
exports.getBoards = getBoards;
const createBoard = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { title, description, color } = req.body;
        if (!title) {
            res.status(400).json({ error: 'Board title is required' });
            return;
        }
        const board = await db_1.prisma.board.create({
            data: {
                title,
                description: description || null,
                color: color || '#2f8159',
                ownerId: userId,
                columns: {
                    create: [
                        { title: 'Todo', order: 1, color: '#0ea5e9' },
                        { title: 'In progress', order: 2, color: '#d97706' },
                        { title: 'Review', order: 3, color: '#ea580c' },
                        { title: 'Done', order: 4, color: '#10b981' }
                    ]
                },
                activities: {
                    create: {
                        userId,
                        action: 'created the board'
                    }
                }
            }
        });
        res.status(201).json({
            board: {
                id: board.id,
                title: board.title,
                description: board.description,
                color: board.color,
                is_owner: true,
                task_count: 0,
                member_count: 1,
                updated_at: board.updatedAt.toISOString(),
                created_at: board.createdAt.toISOString()
            }
        });
    }
    catch (error) {
        console.error('Error creating board:', error);
        res.status(500).json({ error: 'Failed to create board' });
    }
};
exports.createBoard = createBoard;
const getBoardDetail = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const id = req.params.id;
        const board = await db_1.prisma.board.findFirst({
            where: {
                id,
                OR: [
                    { ownerId: userId },
                    { members: { some: { userId } } }
                ]
            },
            include: {
                owner: {
                    select: { id: true, name: true, email: true }
                },
                members: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true }
                        }
                    }
                },
                columns: {
                    orderBy: { order: 'asc' }
                },
                tasks: {
                    include: {
                        assignee: {
                            select: { id: true, name: true, email: true }
                        }
                    },
                    orderBy: { order: 'asc' }
                }
            }
        });
        if (!board) {
            res.status(404).json({ error: 'Board not found' });
            return;
        }
        const membersList = [
            {
                id: board.owner.id,
                name: board.owner.name || 'Owner',
                email: board.owner.email,
                role: 'OWNER'
            },
            ...board.members.map(m => ({
                id: m.user.id,
                name: m.user.name || 'Member',
                email: m.user.email,
                role: m.role
            }))
        ];
        const formattedBoard = {
            id: board.id,
            title: board.title,
            description: board.description,
            color: board.color || '#2f8159',
            is_owner: board.ownerId === userId,
            members: membersList,
            created_at: board.createdAt.toISOString(),
            updated_at: board.updatedAt.toISOString()
        };
        const formattedColumns = board.columns.map(c => ({
            id: c.id,
            board_id: c.boardId,
            title: c.title,
            order: c.order,
            color: c.color
        }));
        const formattedTasks = board.tasks.map(t => ({
            id: t.id,
            board_id: t.boardId,
            column_id: t.columnId,
            title: t.title,
            description: t.description,
            priority: t.priority,
            status: t.status,
            due_date: t.dueDate ? t.dueDate.toISOString() : null,
            order: t.order,
            assignee_id: t.assigneeId,
            assignee: t.assignee ? {
                id: t.assignee.id,
                name: t.assignee.name,
                email: t.assignee.email
            } : null,
            created_at: t.createdAt.toISOString()
        }));
        res.json({
            board: formattedBoard,
            columns: formattedColumns,
            tasks: formattedTasks
        });
    }
    catch (error) {
        console.error('Error fetching board details:', error);
        res.status(500).json({ error: 'Failed to fetch board details' });
    }
};
exports.getBoardDetail = getBoardDetail;
const updateBoard = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const id = req.params.id;
        const { title, description, color } = req.body;
        const board = await db_1.prisma.board.findFirst({
            where: {
                id,
                OR: [
                    { ownerId: userId },
                    { members: { some: { userId } } }
                ]
            }
        });
        if (!board) {
            res.status(404).json({ error: 'Board not found' });
            return;
        }
        const updated = await db_1.prisma.board.update({
            where: { id },
            data: {
                ...(title !== undefined && { title }),
                ...(description !== undefined && { description }),
                ...(color !== undefined && { color })
            }
        });
        await db_1.prisma.activity.create({
            data: {
                boardId: id,
                userId,
                action: `updated board settings`
            }
        });
        res.json({
            board: {
                id: updated.id,
                title: updated.title,
                description: updated.description,
                color: updated.color,
                is_owner: updated.ownerId === userId,
                updated_at: updated.updatedAt.toISOString()
            }
        });
    }
    catch (error) {
        console.error('Error updating board:', error);
        res.status(500).json({ error: 'Failed to update board' });
    }
};
exports.updateBoard = updateBoard;
const deleteBoard = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const id = req.params.id;
        const board = await db_1.prisma.board.findFirst({
            where: { id, ownerId: userId }
        });
        if (!board) {
            res.status(404).json({ error: 'Board not found or permission denied' });
            return;
        }
        await db_1.prisma.board.delete({ where: { id } });
        res.json({ success: true, message: 'Board deleted successfully' });
    }
    catch (error) {
        console.error('Error deleting board:', error);
        res.status(500).json({ error: 'Failed to delete board' });
    }
};
exports.deleteBoard = deleteBoard;
const getBoardActivities = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const id = req.params.id;
        const limit = Number(req.query.limit) || 30;
        const activities = await db_1.prisma.activity.findMany({
            where: { boardId: id },
            include: {
                user: { select: { id: true, name: true } }
            },
            orderBy: { createdAt: 'desc' },
            take: limit
        });
        const formatted = activities.map(a => ({
            id: a.id,
            user_id: a.userId,
            user_name: a.user.name || 'User',
            action: a.action,
            created_at: a.createdAt.toISOString()
        }));
        res.json({ activities: formatted });
    }
    catch (error) {
        console.error('Error fetching board activities:', error);
        res.status(500).json({ error: 'Failed to fetch board activities' });
    }
};
exports.getBoardActivities = getBoardActivities;
const addBoardMember = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const id = req.params.id;
        const { email, role } = req.body;
        if (!email) {
            res.status(400).json({ error: 'Email is required' });
            return;
        }
        const targetUser = await db_1.prisma.user.findUnique({ where: { email } });
        if (!targetUser) {
            res.status(404).json({ error: 'User with this email not found' });
            return;
        }
        const existingMember = await db_1.prisma.boardMember.findUnique({
            where: {
                boardId_userId: { boardId: id, userId: targetUser.id }
            }
        });
        if (existingMember) {
            res.status(400).json({ error: 'User is already a member of this board' });
            return;
        }
        const member = await db_1.prisma.boardMember.create({
            data: {
                boardId: id,
                userId: targetUser.id,
                role: role || 'MEMBER'
            },
            include: {
                user: { select: { id: true, name: true, email: true } }
            }
        });
        await db_1.prisma.activity.create({
            data: {
                boardId: id,
                userId,
                action: `added ${member.user.name || member.user.email} to the board`
            }
        });
        res.status(201).json({
            member: {
                id: member.user.id,
                name: member.user.name || 'Member',
                email: member.user.email,
                role: member.role
            }
        });
    }
    catch (error) {
        console.error('Error adding board member:', error);
        res.status(500).json({ error: 'Failed to add board member' });
    }
};
exports.addBoardMember = addBoardMember;
const removeBoardMember = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const id = req.params.id;
        const memberUserId = req.params.memberUserId;
        await db_1.prisma.boardMember.delete({
            where: {
                boardId_userId: { boardId: id, userId: memberUserId }
            }
        });
        await db_1.prisma.activity.create({
            data: {
                boardId: id,
                userId,
                action: `removed a member from the board`
            }
        });
        res.json({ success: true, message: 'Member removed successfully' });
    }
    catch (error) {
        console.error('Error removing board member:', error);
        res.status(500).json({ error: 'Failed to remove board member' });
    }
};
exports.removeBoardMember = removeBoardMember;
