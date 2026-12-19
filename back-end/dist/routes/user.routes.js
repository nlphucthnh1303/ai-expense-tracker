"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middleware/auth.middleware");
const user_controller_1 = require("../controllers/kanban/user.controller");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticate);
router.get('/search', user_controller_1.searchUsers);
exports.default = router;
