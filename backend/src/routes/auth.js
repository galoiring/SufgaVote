import express from 'express';
import { body } from 'express-validator';
import { adminLogin, coupleLogin } from '../controllers/authController.js';
import handleValidation from '../middleware/validation.js';
import rateLimit from '../middleware/rateLimit.js';

const router = express.Router();
const loginLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 30 });

router.post('/admin/login', loginLimiter, [body('password').isString().notEmpty()], handleValidation, adminLogin);
router.post('/couple/login', loginLimiter, [body('loginCode').isString().notEmpty()], handleValidation, coupleLogin);

export default router;
