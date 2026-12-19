"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteColumn = exports.updateColumn = exports.createColumn = void 0;
const db_1 = require("../../db");
const createColumn = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const boardId = req.params.boardId;
        const { title, color } = req.body;
        if (!title) {
            res.status(400).json({ error: 'Column title is required' });
            return;
        }
        const lastColumn = await db_1.prisma.column.findFirst({
            where: { boardId },
            orderBy: { order: 'desc' }
        });
        const column = await db_1.prisma.column.create({
            data: {
                boardId,
                title,
                order: (lastColumn?.order || 0) + 1,
                color: color || null
            }
        });
        await db_1.prisma.activity.create({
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
    }
    catch (error) {
        console.error('Error creating column:', error);
        res.status(500).json({ error: 'Failed to create column' });
    }
};
exports.createColumn = createColumn;
const updateColumn = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { boardId, columnId } = req.params;
        const { title, color, order } = req.body;
        const updated = await db_1.prisma.column.update({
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
    }
    catch (error) {
        console.error('Error updating column:', error);
        res.status(500).json({ error: 'Failed to update column' });
    }
};
exports.updateColumn = updateColumn;
const deleteColumn = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { boardId, columnId } = req.params;
        const column = await db_1.prisma.column.findUnique({ where: { id: columnId } });
        if (column) {
            await db_1.prisma.column.delete({ where: { id: columnId } });
            await db_1.prisma.activity.create({
                data: { boardId, userId, action: `deleted column "${column.title}"` }
            });
        }
        res.json({ success: true, message: 'Column deleted successfully' });
    }
    catch (error) {
        console.error('Error deleting column:', error);
        res.status(500).json({ error: 'Failed to delete column' });
    }
};
exports.deleteColumn = deleteColumn;
