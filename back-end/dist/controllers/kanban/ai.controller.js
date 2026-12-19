"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.boardSummary = exports.breakdownTask = exports.generateTasks = void 0;
const db_1 = require("../../db");
const generateTasks = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const boardId = req.params.boardId;
        const { prompt, goal } = req.body;
        const userPrompt = goal || prompt || 'Build application features';
        const columns = await db_1.prisma.column.findMany({
            where: { boardId },
            orderBy: { order: 'asc' }
        });
        const targetColumn = columns[0] ?? await db_1.prisma.column.create({
            data: { boardId, title: 'Todo', order: 1, color: '#0ea5e9' }
        });
        const tasksToCreate = [
            {
                title: `Research requirements for: ${userPrompt.slice(0, 40)}`,
                description: `Analyze target goals, user requirements, and system design for ${userPrompt}.`,
                priority: 'high'
            },
            {
                title: `Design architecture & UI wireframes`,
                description: `Create component mockups, data schemas, and API contracts.`,
                priority: 'medium'
            },
            {
                title: `Implement core module logic`,
                description: `Build foundational business logic and test coverage.`,
                priority: 'high'
            },
            {
                title: `Integration testing & deployment`,
                description: `Perform end-to-end testing, verify edge cases, and release to staging.`,
                priority: 'medium'
            }
        ];
        const createdTasks = [];
        for (let i = 0; i < tasksToCreate.length; i++) {
            const item = tasksToCreate[i];
            const task = await db_1.prisma.task.create({
                data: {
                    boardId,
                    columnId: targetColumn.id,
                    title: item.title,
                    description: item.description,
                    priority: item.priority,
                    status: targetColumn.title,
                    creatorId: userId,
                    order: i + 1
                }
            });
            createdTasks.push({
                id: task.id,
                board_id: task.boardId,
                column_id: task.columnId,
                title: task.title,
                description: task.description,
                priority: task.priority,
                status: task.status,
                due_date: null,
                order: task.order,
                assignee_id: null,
                assignee: null,
                created_at: task.createdAt.toISOString()
            });
        }
        await db_1.prisma.activity.create({
            data: {
                boardId,
                userId,
                action: `used AI to generate ${createdTasks.length} tasks`
            }
        });
        res.json({ tasks: createdTasks });
    }
    catch (error) {
        console.error('Error generating AI tasks:', error);
        res.status(500).json({ error: 'Failed to generate tasks with AI' });
    }
};
exports.generateTasks = generateTasks;
const breakdownTask = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const title = req.body.title || 'Complex Task';
        const subtasks = [
            `Define technical specs for ${title.slice(0, 30)}`,
            `Set up database schemas & API endpoints`,
            `Build frontend components & state management`,
            `Write unit tests and perform code review`
        ];
        res.json({ subtasks });
    }
    catch (error) {
        console.error('Error breaking down task:', error);
        res.status(500).json({ error: 'Failed to breakdown task' });
    }
};
exports.breakdownTask = breakdownTask;
const boardSummary = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const boardId = req.params.boardId;
        const board = await db_1.prisma.board.findUnique({ where: { id: boardId } });
        const columnCount = await db_1.prisma.column.count({ where: { boardId } });
        const taskCount = await db_1.prisma.task.count({ where: { boardId } });
        if (!board) {
            res.status(404).json({ error: 'Board not found' });
            return;
        }
        const summary = `Board "${board.title}" has ${columnCount} workflow columns and ${taskCount} total tasks. Sprint progress is healthy and team collaboration is active.`;
        res.json({ summary });
    }
    catch (error) {
        console.error('Error summarizing board:', error);
        res.status(500).json({ error: 'Failed to summarize board' });
    }
};
exports.boardSummary = boardSummary;
