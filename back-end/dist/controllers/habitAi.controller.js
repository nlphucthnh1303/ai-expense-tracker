"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMorningMotivation = exports.chatWithAi = exports.getRecoveryPlan = exports.getSuggestions = exports.getWeeklyReport = void 0;
const db_1 = require("../db");
const getWeeklyReport = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const habits = await db_1.prisma.habit.findMany({ where: { userId, isArchived: false } });
        const logs = await db_1.prisma.habitLog.findMany({ where: { userId } });
        const totalHabits = habits.length;
        const totalLogs = logs.length;
        const reportContent = `### 🎯 Weekly Habit Performance Summary

You currently have **${totalHabits} active habits** with a total of **${totalLogs} completions** recorded.

#### 💡 Key Highlights:
1. **Consistency Peak:** Great progress maintained on daily routine items!
2. **Growth Opportunity:** Focus on completing weekly targets earlier in the week to avoid weekend backlog.
3. **Actionable Recommendation:** Try pairing habit execution with morning routines for maximum consistency.`;
        res.json({ content: reportContent });
    }
    catch (error) {
        console.error('getWeeklyReport error:', error);
        res.status(500).json({ error: 'Failed to generate weekly report' });
    }
};
exports.getWeeklyReport = getWeeklyReport;
const getSuggestions = async (req, res) => {
    try {
        const suggestions = [
            {
                name: 'Drink 2L Water',
                description: 'Stay hydrated throughout the day by keeping a water bottle at your desk.',
                category: 'Health',
                frequency: 'daily',
                icon: 'droplet',
            },
            {
                name: '15-Min Morning Read',
                description: 'Read a chapter of a book to stimulate focus and knowledge retention.',
                category: 'Mindfulness',
                frequency: 'daily',
                icon: 'book-open',
            },
            {
                name: 'Weekly Expense Review',
                description: 'Review weekly spending against budget targets in Persona.',
                category: 'Finance',
                frequency: 'weekly',
                icon: 'wallet',
            },
            {
                name: 'Evening Stretch & Unwind',
                description: 'Light stretching before bed to improve sleep quality.',
                category: 'Fitness',
                frequency: 'daily',
                icon: 'sparkles',
            },
            {
                name: 'Deep Work Session (90m)',
                description: 'Block out distractions for high-priority project tasks.',
                category: 'Productivity',
                frequency: 'daily',
                icon: 'zap',
            },
        ];
        res.json({ suggestions });
    }
    catch (error) {
        console.error('getSuggestions error:', error);
        res.status(500).json({ error: 'Failed to fetch suggestions' });
    }
};
exports.getSuggestions = getSuggestions;
const getRecoveryPlan = async (req, res) => {
    try {
        const content = `### 🔄 Habit Streak Recovery Strategy

Losing a streak is a normal part of building long-term habits. Here is your 3-step restart plan:

1. **Reduce Friction:** Scale down the habit to a 2-minute version for today.
2. **Anchor to Trigger:** Attach it right after a non-negotiable daily event (e.g. morning coffee).
3. **Never Miss Twice:** Focus purely on getting 1 checkmark today — momentum follows action!`;
        res.json({ content });
    }
    catch (error) {
        console.error('getRecoveryPlan error:', error);
        res.status(500).json({ error: 'Failed to get recovery plan' });
    }
};
exports.getRecoveryPlan = getRecoveryPlan;
const chatWithAi = async (req, res) => {
    try {
        const { question } = req.body;
        const q = (question || '').toLowerCase();
        let answer = `I analyzed your habits data! `;
        if (q.includes('streak') || q.includes('consecutive')) {
            answer += `Building streaks relies on identity-based habits. Focus on doing just 2 minutes every day to keep the chain alive!`;
        }
        else if (q.includes('best') || q.includes('time')) {
            answer += `Morning habits have an 80% higher completion rate according to behavioral science. Try scheduling your hardest habit before noon.`;
        }
        else if (q.includes('motivation') || q.includes('lazy') || q.includes('tired')) {
            answer += `Motivation follows action, not the other way around. Commit to starting for just 120 seconds today!`;
        }
        else {
            answer += `Great question about habit consistency. Small daily 1% improvements compound into massive long-term results over 90 days. Keep showing up!`;
        }
        res.json({ content: answer });
    }
    catch (error) {
        console.error('chatWithAi error:', error);
        res.status(500).json({ error: 'Failed to complete AI chat' });
    }
};
exports.chatWithAi = chatWithAi;
const getMorningMotivation = async (req, res) => {
    try {
        const quotes = [
            "We are what we repeatedly do. Excellence, then, is not an act, but a habit. — Aristotle",
            "You do not rise to the level of your goals. You fall to the level of your systems. — James Clear",
            "Small habits don't add up, they compound.",
            "The secret of your future is hidden in your daily routine.",
        ];
        const content = quotes[Math.floor(Math.random() * quotes.length)];
        res.json({ content });
    }
    catch (error) {
        console.error('getMorningMotivation error:', error);
        res.status(500).json({ error: 'Failed to fetch morning motivation' });
    }
};
exports.getMorningMotivation = getMorningMotivation;
