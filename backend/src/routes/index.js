import { Router } from 'express';
import { body } from 'express-validator';
import multer from 'multer';
import { asyncHandler } from '../middleware/errorHandler.js';
import { optionalAuth, requireAdmin, requireAuth } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

import {
  getMe,
  registerStudent,
  syncProfile,
  updatePreferences,
} from '../controllers/authController.js';
import { getPublicStats, listSkills } from '../controllers/skillController.js';
import {
  addMySkill,
  exploreStudents,
  getDashboard,
  getMatchingStudents,
  getMySkills,
  getStudentProfile,
  removeMySkill,
  updateMyProfile,
  updateMySkills,
  uploadMyAvatar,
} from '../controllers/userController.js';
import {
  createExchange,
  listExchanges,
  updateExchangeStatus,
} from '../controllers/exchangeController.js';
import {
  createSession,
  listSessions,
  updateSession,
} from '../controllers/sessionController.js';
import {
  getMessages,
  listConversations,
  sendMessage,
} from '../controllers/messageController.js';
import {
  createReview,
  getUserReviews,
  listMyReviews,
} from '../controllers/reviewController.js';
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notificationController.js';
import { createReport } from '../controllers/reportController.js';
import {
  createCategoryAdmin,
  createSkillAdmin,
  deleteSkillAdmin,
  getAdminOverview,
  listAllExchangesAdmin,
  listAllSkillsAdmin,
  listAllUsers,
  listCategoriesAdmin,
  listReportsAdmin,
  renameCategoryAdmin,
  toggleCategoryStatusAdmin,
  toggleUserStatus,
  updateExchangeStatusAdmin,
  updateReportAdmin,
  updateSkillAdmin,
} from '../controllers/adminController.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed for profile avatars.'));
    }
  },
});

const router = Router();

// ============================================================================
// PUBLIC ROUTES (No authentication required; optionalAuth enriches matches)
// ============================================================================
router.post(
  '/auth/register',
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters.'),
    body('email').isEmail().withMessage('Please provide a valid email address.'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long.'),
  ],
  validateRequest,
  asyncHandler(registerStudent)
);

router.get('/public/stats', asyncHandler(getPublicStats));
router.get('/skills', asyncHandler(listSkills));
router.get('/students', optionalAuth, asyncHandler(exploreStudents));
router.get('/students/:id', optionalAuth, asyncHandler(getStudentProfile));
router.get('/reviews/user/:userId', asyncHandler(getUserReviews));

// ============================================================================
// AUTHENTICATED ROUTES
// ============================================================================
router.use(requireAuth);

// Auth & Account
router.get('/auth/me', asyncHandler(getMe));
router.post('/auth/sync', asyncHandler(syncProfile));
router.put('/auth/preferences', asyncHandler(updatePreferences));

// Student Dashboard, Profile, Skills & Matching
router.get('/users/dashboard', asyncHandler(getDashboard));
router.get('/users/explore', asyncHandler(exploreStudents));
router.get('/users/matches', asyncHandler(getMatchingStudents));
router.get('/users/me/skills', asyncHandler(getMySkills));
router.put('/users/me/skills', asyncHandler(updateMySkills));
router.post('/users/me/skills', asyncHandler(addMySkill));
router.delete('/users/me/skills/:userSkillId', asyncHandler(removeMySkill));
router.put('/users/me', asyncHandler(updateMyProfile));
router.post('/users/me/avatar', upload.single('avatar'), asyncHandler(uploadMyAvatar));
router.get('/users/:id', asyncHandler(getStudentProfile));

// Exchange Requests
router.get('/exchanges', asyncHandler(listExchanges));
router.post('/exchanges', asyncHandler(createExchange));
router.patch('/exchanges/:id/status', asyncHandler(updateExchangeStatus));

// Learning Sessions
router.get('/sessions', asyncHandler(listSessions));
router.post(
  '/sessions',
  [
    body('exchange_request_id').notEmpty().withMessage('Exchange request is required.'),
    body('title').trim().isLength({ min: 3 }).withMessage('Session title must be at least 3 characters.'),
    body('scheduled_at').isISO8601().withMessage('Valid scheduled date/time is required.'),
  ],
  validateRequest,
  asyncHandler(createSession)
);
router.patch('/sessions/:id', asyncHandler(updateSession));

// Real-Time Chat Messages
router.get('/messages/conversations', asyncHandler(listConversations));
router.get('/messages/:exchangeRequestId', asyncHandler(getMessages));
router.post('/messages/:exchangeRequestId', asyncHandler(sendMessage));

// Reviews & Ratings
router.get('/reviews/me', asyncHandler(listMyReviews));
router.post('/reviews', asyncHandler(createReview));

// Notifications
router.get('/notifications', asyncHandler(listNotifications));
router.patch('/notifications/read-all', asyncHandler(markAllNotificationsRead));
router.patch('/notifications/:id/read', asyncHandler(markNotificationRead));
router.delete('/notifications/:id', asyncHandler(deleteNotification));

// Moderation Reports
router.post('/reports', asyncHandler(createReport));

// ============================================================================
// ADMIN ROUTES (Strictly role === 'admin')
// ============================================================================
router.use('/admin', requireAdmin);
router.get('/admin/overview', asyncHandler(getAdminOverview));
router.get('/admin/users', asyncHandler(listAllUsers));
router.patch('/admin/users/:id/status', asyncHandler(toggleUserStatus));

router.get('/admin/skills', asyncHandler(listAllSkillsAdmin));
router.post('/admin/skills', asyncHandler(createSkillAdmin));
router.patch('/admin/skills/:id', asyncHandler(updateSkillAdmin));
router.delete('/admin/skills/:id', asyncHandler(deleteSkillAdmin));

router.get('/admin/categories', asyncHandler(listCategoriesAdmin));
router.post('/admin/categories', asyncHandler(createCategoryAdmin));
router.patch('/admin/categories/rename', asyncHandler(renameCategoryAdmin));
router.patch('/admin/categories/status', asyncHandler(toggleCategoryStatusAdmin));

router.get('/admin/exchanges', asyncHandler(listAllExchangesAdmin));
router.patch('/admin/exchanges/:id/status', asyncHandler(updateExchangeStatusAdmin));

router.get('/admin/reports', asyncHandler(listReportsAdmin));
router.patch('/admin/reports/:id', asyncHandler(updateReportAdmin));

export default router;
