import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  syncSession, assignHospitalFacilities, listPendingUsers, reviewUser,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many authentication attempts. Try again later.', error: { code: 'AUTH_RATE_LIMIT' } } });

router.post('/session', authLimiter, protect, syncSession);
router.get('/users/pending', protect, authorize('admin'), listPendingUsers);
router.patch('/users/:userId/review', protect, authorize('admin'), reviewUser);
router.patch('/users/:userId/hospitals', protect, authorize('admin'), assignHospitalFacilities);

export default router;
