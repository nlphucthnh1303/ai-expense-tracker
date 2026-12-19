"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteTask = exports.moveTask = exports.updateTask = exports.createTask = exports.getTasks = void 0;
const db_1 = require("../../db");
const formatTask = (t) => ({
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
    assignee: t.assignee
        ? { id: t.assignee.id, name: t.assignee.name, email: t.assignee.email }
        : null,
    created_at: t.createdAt.toISOString()
});
const getTasks = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const boardId = req.params.boardId;
        const tasks = await db_1.prisma.task.findMany({
            where: { boardId },
            include: { assignee: { select: { id: true, name: true, email: true } } },
            orderBy: { order: 'asc' }
        });
        res.json({ tasks: tasks.map(formatTask) });
    }
    catch (error) {
        console.error('Error fetching tasks:', error);
        res.status(500).json({ error: 'Failed to fetch tasks' });
    }
};
exports.getTasks = getTasks;
const createTask = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const boardId = req.params.boardId;
        const { column_id, columnId, title, description, priority, dueDate, assignee_id, assigneeId } = req.body;
        const targetColumnId = (columnId || column_id);
        if (!title || !targetColumnId) {
            res.status(400).json({ error: 'Task title and column_id are required' });
            return;
        }
        const column = await db_1.prisma.column.findUnique({ where: { id: targetColumnId } });
        const lastTask = await db_1.prisma.task.findFirst({
            where: { columnId: targetColumnId },
            orderBy: { order: 'desc' }
        });
        const task = await db_1.prisma.task.create({
            data: {
                boardId,
                columnId: targetColumnId,
                title,
                description: description || null,
                priority: priority || 'medium',
                status: column?.title || null,
                dueDate: dueDate ? new Date(dueDate) : null,
                assigneeId: (assigneeId || assignee_id || null),
                creatorId: userId,
                order: (lastTask?.order || 0) + 1
            },
            include: { assignee: { select: { id: true, name: true, email: true } } }
        });
        await db_1.prisma.activity.create({
            data: { boardId, userId, action: `created task "${task.title}"` }
        });
        res.status(201).json({ task: formatTask(task) });
    }
    catch (error) {
        console.error('Error creating task:', error);
        res.status(500).json({ error: 'Failed to create task' });
    }
};
exports.createTask = createTask;
const updateTask = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const taskId = req.params.taskId;
        const { title, description, priority, status, dueDate, due_date, assignee_id, assigneeId, column_id, columnId } = req.body;
        const targetColumnId = (columnId !== undefined ? columnId : column_id);
        const targetAssigneeId = (assigneeId !== undefined ? assigneeId : assignee_id);
        const rawDate = dueDate !== undefined ? dueDate : due_date;
        const updated = await db_1.prisma.task.update({
            where: { id: taskId },
            data: {
                ...(title !== undefined && { title }),
                ...(description !== undefined && { description }),
                ...(priority !== undefined && { priority }),
                ...(status !== undefined && { status }),
                ...(targetColumnId !== undefined && { columnId: targetColumnId }),
                ...(rawDate !== undefined && { dueDate: rawDate ? new Date(rawDate) : null }),
                ...(targetAssigneeId !== undefined && { assigneeId: targetAssigneeId || null })
            },
            include: { assignee: { select: { id: true, name: true, email: true } } }
        });
        res.json({ task: formatTask(updated) });
    }
    catch (error) {
        console.error('Error updating task:', error);
        res.status(500).json({ error: 'Failed to update task' });
    }
};
exports.updateTask = updateTask;
const moveTask = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { boardId, taskId } = req.params;
        const { column_id, columnId, order } = req.body;
        const targetColumnId = (columnId || column_id);
        const column = await db_1.prisma.column.findUnique({ where: { id: targetColumnId } });
        const updated = await db_1.prisma.task.update({
            where: { id: taskId },
            data: {
                columnId: targetColumnId,
                order: Number(order || 0),
                ...(column?.title !== undefined && { status: column.title })
            },
            include: { assignee: { select: { id: true, name: true, email: true } } }
        });
        res.json({ task: formatTask(updated) });
    }
    catch (error) {
        console.error('Error moving task:', error);
        res.status(500).json({ error: 'Failed to move task' });
    }
};
exports.moveTask = moveTask;
const deleteTask = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { boardId, taskId } = req.params;
        const task = await db_1.prisma.task.findUnique({ where: { id: taskId } });
        if (task) {
            await db_1.prisma.task.delete({ where: { id: taskId } });
            await db_1.prisma.activity.create({
                data: { boardId, userId, action: `deleted task "${task.title}"` }
            });
        }
        res.json({ success: true, message: 'Task deleted successfully' });
    }
    catch (error) {
        console.error('Error deleting task:', error);
        res.status(500).json({ error: 'Failed to delete task' });
    }
};
exports.deleteTask = deleteTask;
