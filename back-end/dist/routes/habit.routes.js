"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const habit_controller_1 = require("../controllers/habit.controller");
const habitAi_controller_1 = require("../controllers/habitAi.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticate);
// Habits CRUD
router.get('/', habit_controller_1.getHabits);
router.post('/', habit_controller_1.createHabit);
router.put('/:id/archive', habit_controller_1.archiveHabit);
router.put('/:id', habit_controller_1.updateHabit);
router.delete('/:id', habit_controller_1.deleteHabit);
// Mounted at /api/ai in routes/index.ts.
router.post('/weekly-report', habitAi_controller_1.getWeeklyReport);
router.post('/suggest-habits', habitAi_controller_1.getSuggestions);
router.post('/recovery-plan', habitAi_controller_1.getRecoveryPlan);
router.post('/chat', habitAi_controller_1.chatWithAi);
router.get('/morning', habitAi_controller_1.getMorningMotivation);
exports.default = router;
