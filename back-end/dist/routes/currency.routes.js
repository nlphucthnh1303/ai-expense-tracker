"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const currency_controller_1 = require("../controllers/currency.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const router = (0, express_1.Router)();
// Apply auth middleware to protect these routes
router.use(auth_middleware_1.authenticate);
router.get('/', currency_controller_1.CurrencyController.getCurrencies);
router.get('/base', currency_controller_1.CurrencyController.getBaseCurrency);
exports.default = router;
