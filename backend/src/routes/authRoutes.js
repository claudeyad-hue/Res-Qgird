import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  register, login, getMe, logout, assignHospitalFacilities, verifyEmail,
  resendVerification, requestPasswordReset, resetPassword, listPendingUsers, reviewUser,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();
const mailActionLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 5, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many email requests. Try again later.', error: { code: 'EMAIL_RATE_LIMIT' } } });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many authentication attempts. Try again later.', error: { code: 'AUTH_RATE_LIMIT' } } });

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/verify-email', authLimiter, verifyEmail);
router.post('/resend-verification', mailActionLimiter, resendVerification);
router.post('/password-reset/request', mailActionLimiter, requestPasswordReset);
router.post('/password-reset/confirm', authLimiter, resetPassword);
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);
router.get('/users/pending', protect, authorize('admin'), listPendingUsers);
router.patch('/users/:userId/review', protect, authorize('admin'), reviewUser);
router.patch('/users/:userId/hospitals', protect, authorize('admin'), assignHospitalFacilities);

export default router;
