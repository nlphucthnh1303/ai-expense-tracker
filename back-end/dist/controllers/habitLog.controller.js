"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHabitStats = exports.getStats = exports.getHeatmap = exports.getRangeLogs = exports.getTodayLogs = exports.unlogHabit = exports.logHabit = void 0;
const db_1 = require("../db");
const todayKey = () => new Date().toISOString().split('T')[0];
const formatLog = (l) => ({
    _id: l.id,
    id: l.id,
    userId: l.userId,
    habitId: l.habitId,
    completedDate: l.completedDate,
    createdAt: l.createdAt.toISOString(),
});
const calculateStreaks = (sortedKeys) => {
    if (!sortedKeys.length)
        return { current: 0, longest: 0 };
    const set = new Set(sortedKeys);
    const today = todayKey();
    const dToday = new Date(today);
    const dYesterday = new Date(dToday);
    dYesterday.setDate(dYesterday.getDate() - 1);
    const yesterdayKey = dYesterday.toISOString().split('T')[0];
    let current = 0;
    if (set.has(today) || set.has(yesterdayKey)) {
        let cursor = set.has(today) ? dToday : dYesterday;
        while (true) {
            const key = cursor.toISOString().split('T')[0];
            if (set.has(key)) {
                current += 1;
                cursor.setDate(cursor.getDate() - 1);
            }
            else {
                break;
            }
        }
    }
    // Calculate longest streak
    const sortedAsc = [...sortedKeys].sort();
    let longest = 0;
    let run = 0;
    let prevDate = null;
    for (const dateStr of sortedAsc) {
        const curDate = new Date(dateStr);
        if (prevDate) {
            const diffDays = Math.round((curDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
            if (diffDays === 1) {
                run += 1;
            }
            else if (diffDays > 1) {
                run = 1;
            }
        }
        else {
            run = 1;
        }
        if (run > longest)
            longest = run;
        prevDate = curDate;
    }
    return { current, longest };
};
const logHabit = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { habitId, date } = req.body;
        const completedDate = date || todayKey();
        const existing = await db_1.prisma.habitLog.findFirst({
            where: { habitId, completedDate, userId },
        });
        if (existing) {
            res.json(formatLog(existing));
            return;
        }
        const log = await db_1.prisma.habitLog.create({
            data: {
                habitId,
                completedDate,
                userId,
            },
        });
        res.status(201).json(formatLog(log));
    }
    catch (error) {
        console.error('logHabit error:', error);
        res.status(500).json({ error: 'Failed to log habit' });
    }
};
exports.logHabit = logHabit;
const unlogHabit = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { habitId, date } = req.body;
        const completedDate = date || todayKey();
        await db_1.prisma.habitLog.deleteMany({
            where: { habitId, completedDate, userId },
        });
        res.json({ message: 'Unmarked' });
    }
    catch (error) {
        console.error('unlogHabit error:', error);
        res.status(500).json({ error: 'Failed to unlog habit' });
    }
};
exports.unlogHabit = unlogHabit;
const getTodayLogs = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const today = todayKey();
        const logs = await db_1.prisma.habitLog.findMany({
            where: { userId, completedDate: today },
        });
        res.json(logs.map(formatLog));
    }
    catch (error) {
        console.error('getTodayLogs error:', error);
        res.status(500).json({ error: 'Failed to fetch today logs' });
    }
};
exports.getTodayLogs = getTodayLogs;
const getRangeLogs = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { start, end } = req.query;
        const logs = await db_1.prisma.habitLog.findMany({
            where: {
                userId,
                ...(start && end
                    ? { completedDate: { gte: start, lte: end } }
                    : {}),
            },
        });
        res.json(logs.map(formatLog));
    }
    catch (error) {
        console.error('getRangeLogs error:', error);
        res.status(500).json({ error: 'Failed to fetch range logs' });
    }
};
exports.getRangeLogs = getRangeLogs;
const getHeatmap = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const days = [];
        const end = new Date();
        const startDate = new Date();
        startDate.setDate(end.getDate() - 89);
        const startKey = startDate.toISOString().split('T')[0];
        const logs = await db_1.prisma.habitLog.findMany({
            where: {
                userId,
                completedDate: { gte: startKey },
            },
        });
        const countMap = new Map();
        for (const log of logs) {
            countMap.set(log.completedDate, (countMap.get(log.completedDate) || 0) + 1);
        }
        for (let i = 89; i >= 0; i--) {
            const d = new Date();
            d.setDate(end.getDate() - i);
            const key = d.toISOString().split('T')[0];
            days.push({ date: key, count: countMap.get(key) || 0 });
        }
        res.json(days);
    }
    catch (error) {
        console.error('getHeatmap error:', error);
        res.status(500).json({ error: 'Failed to fetch heatmap' });
    }
};
exports.getHeatmap = getHeatmap;
const getStats = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const habits = await db_1.prisma.habit.findMany({
            where: { userId, isArchived: false },
        });
        const days30 = [];
        const today = new Date();
        for (let i = 29; i >= 0; i--) {
            const d = new Date();
            d.setDate(today.getDate() - i);
            days30.push(d.toISOString().split('T')[0]);
        }
        const start30 = days30[0];
        const end30 = days30[days30.length - 1];
        const logs = await db_1.prisma.habitLog.findMany({
            where: {
                userId,
                completedDate: { gte: start30, lte: end30 },
            },
        });
        const perHabit = habits.map((h) => {
            const hLogs = logs.filter((l) => l.habitId === h.id);
            const keys = hLogs.map((l) => l.completedDate);
            const { current, longest } = calculateStreaks(keys);
            return {
                habitId: h.id,
                _id: h.id,
                name: h.name,
                icon: h.icon,
                color: h.color,
                category: h.category,
                completions30d: hLogs.length,
                currentStreak: current,
                longestStreak: longest,
            };
        });
        res.json({ perHabit, days: days30 });
    }
    catch (error) {
        console.error('getStats error:', error);
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
};
exports.getStats = getStats;
const getHabitStats = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const habitId = req.params.id;
        const habit = await db_1.prisma.habit.findFirst({
            where: { id: habitId, userId },
        });
        if (!habit) {
            res.status(404).json({ message: 'Not found' });
            return;
        }
        const logs = await db_1.prisma.habitLog.findMany({
            where: { habitId, userId },
            orderBy: { completedDate: 'desc' },
        });
        const keys = logs.map((l) => l.completedDate);
        const { current, longest } = calculateStreaks(keys);
        const completionRate = habit.targetDays ? Math.min(100, Math.round((logs.length / (habit.targetDays * 4)) * 100)) : 75;
        res.json({
            habit: {
                _id: habit.id,
                id: habit.id,
                name: habit.name,
                description: habit.description,
                category: habit.category,
                color: habit.color,
                icon: habit.icon,
            },
            totalCompletions: logs.length,
            currentStreak: current,
            longestStreak: longest,
            completionRate,
            monthly: {},
        });
    }
    catch (error) {
        console.error('getHabitStats error:', error);
        res.status(500).json({ error: 'Failed to fetch habit stats' });
    }
};
exports.getHabitStats = getHabitStats;
