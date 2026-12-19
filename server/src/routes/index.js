import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import { protect, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { upload } from '../middleware/upload.js';
import * as S from '../validators/schemas.js';
import * as auth from '../controllers/authController.js';
import * as users from '../controllers/userController.js';
import * as tickets from '../controllers/ticketController.js';
import * as notifs from '../controllers/notificationController.js';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'test' ? 10000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts, please try again in a few minutes' },
});

const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok' }));

// ── Auth ──
router.post('/auth/register', authLimiter, validate(S.registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(S.loginSchema), auth.login);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', protect, auth.me);
router.post('/auth/forgot-password', authLimiter, validate(S.forgotSchema), auth.forgotPassword);
router.post('/auth/reset-password/:token', authLimiter, validate(S.resetSchema), auth.resetPassword);

// ── Users ──
router.get('/users/admins', protect, users.listAdmins);
router.patch('/users/me', protect, validate(S.profileSchema), users.updateProfile);
router.patch('/users/me/password', protect, validate(S.changePasswordSchema), users.changePassword);
router.get('/users', protect, requireRole('admin'), validate(S.userQuerySchema, 'query'), users.listUsers);
router.patch('/users/:id', protect, requireRole('admin'), validate(S.adminUserUpdateSchema), users.adminUpdateUser);

// ── Tickets ──
router.get('/tickets', protect, validate(S.ticketQuerySchema, 'query'), tickets.listTickets);
router.get('/tickets/stats', protect, tickets.ticketStats);
router.post('/tickets', protect, upload.array('files', 5), validate(S.ticketCreateSchema), tickets.createTicket);
router.get('/tickets/:id', protect, tickets.getTicket);
router.patch('/tickets/:id', protect, validate(S.ticketUpdateSchema), tickets.updateTicket);
router.delete('/tickets/:id', protect, tickets.deleteTicket);
router.post('/tickets/:id/comments', protect, upload.array('files', 5), validate(S.commentSchema), tickets.addComment);
router.get('/tickets/:id/attachments/:filename', protect, tickets.downloadAttachment);

// ── Notifications ──
router.get('/notifications', protect, notifs.listNotifications);
router.patch('/notifications/read-all', protect, notifs.markAllRead);
router.patch('/notifications/:id/read', protect, notifs.markRead);

export default router;
