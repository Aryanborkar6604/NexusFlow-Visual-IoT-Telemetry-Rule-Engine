
import { Router } from 'express';

import {
  register,
  verifyEmail,
  login,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.js';

const router = Router();

// Registration and email verification
router.post('/register', register);
router.get('/verify-email/:token', verifyEmail);

// Login
router.post('/login', login);

// Forgot password and reset password
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

export default router;
