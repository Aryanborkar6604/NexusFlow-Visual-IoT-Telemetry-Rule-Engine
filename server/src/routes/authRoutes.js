
import { Router } from 'express';

import {
  register,
  verifyEmail,
  login,
  forgotPassword,
  resetPassword,
  getProfile,
  updateProfile,
  changePassword,
} from '../controllers/authController.js';

import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

// Registration and email verification
router.post('/register', register);
router.get('/verify-email/:token', verifyEmail);

// Login
router.post('/login', login);

// Forgot password and reset password
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Protected profile routes
router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfile);
router.put('/change-password', authenticate, changePassword);

export default router;
