
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';

import { User } from '../models/User.js';
import { ENV } from '../config/env.js';
import { isDbConnected } from '../config/db.js';
import { sendEmail } from '../services/emailService.js';

// Generate login JWT
function generateToken(user) {
  if (!ENV.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured.');
  }

  return jwt.sign(
    {
      userId: user._id,
      email: user.email,
      role: user.role,
      factoryId: user.factoryId,
    },
    ENV.JWT_SECRET,
    { expiresIn: '24h' }
  );
}

// REGISTER
export async function register(req, res) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        error: 'Database is not available.',
      });
    }

    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        error: 'Name, email and password are required.',
      });
    }

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({
        error: 'Invalid input.',
      });
    }

    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({
        error: 'Password must be between 8 and 128 characters.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const verificationToken = crypto.randomBytes(32).toString('hex');

    const verificationTokenHash = crypto
      .createHash('sha256')
      .update(verificationToken)
      .digest('hex');

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'viewer',
      factoryId: ENV.DEFAULT_FACTORY_ID,
      emailVerified: false,
      emailVerificationTokenHash: verificationTokenHash,
      emailVerificationExpires: new Date(
        Date.now() + 24 * 60 * 60 * 1000
      ),
    });

    const verificationUrl =
      `${ENV.CLIENT_ORIGIN}/verify-email?token=${verificationToken}`;

    try {
      await sendEmail({
        to: user.email,
        subject: 'Verify your NexusFlow account',
        text: `Welcome to NexusFlow! Verify your email using this link: ${verificationUrl}`,
        html: `
          <h2>Welcome to NexusFlow!</h2>
          <p>Thank you for registering.</p>
          <p>Click below to verify your email address:</p>
          <a href="${verificationUrl}">Verify Email</a>
          <p>This link expires in 24 hours.</p>
        `,
      });
    } catch (emailError) {
      await User.deleteOne({ _id: user._id });

      console.error(
        'Verification email failed:',
        emailError.message
      );

      return res.status(503).json({
        error: 'Could not send verification email. Please try again.',
      });
    }

    return res.status(201).json({
      message:
        'Registration successful. Please check your email to verify your account.',
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'An account with this email already exists.',
      });
    }

    console.error('Registration error:', error.message);

    return res.status(500).json({
      error: 'Registration failed.',
    });
  }
}

// VERIFY EMAIL
export async function verifyEmail(req, res) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        error: 'Database is not available.',
      });
    }

    const { token } = req.params;

    if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({
        error: 'Invalid verification link.',
      });
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        error: 'Verification link is invalid or expired.',
      });
    }

    user.emailVerified = true;
    user.emailVerificationTokenHash = null;
    user.emailVerificationExpires = null;

    await user.save();

    return res.json({
      message: 'Email verified successfully. You can now log in.',
    });
  } catch (error) {
    console.error('Email verification error:', error.message);

    return res.status(500).json({
      error: 'Email verification failed.',
    });
  }
}

// LOGIN
export async function login(req, res) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        error: 'Database is not available. Please try again later.',
      });
    }

    const { email, password } = req.body;

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        error: 'Email and password are required.',
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(401).json({
        error: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!isMatch) {
      return res.status(401).json({
        error: 'Invalid email or password.',
      });
    }

    if (!user.emailVerified) {
      return res.status(403).json({
        error: 'Please verify your email before logging in.',
      });
    }

    const token = generateToken(user);

    return res.json({
      message: 'Login successful.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        factoryId: user.factoryId,
      },
    });
  } catch (error) {
    console.error('Login error:', error.message);

    return res.status(500).json({
      error: 'Login failed.',
    });
  }
}

// FORGOT PASSWORD
export async function forgotPassword(req, res) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        error: 'Database is not available.',
      });
    }

    const { email } = req.body;

    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        error: 'Please enter your email address.',
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
      emailVerified: true,
    });

    const message =
      'If a verified account exists, a password reset link will be sent to your email.';

    if (!user) {
      return res.json({ message });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');

    const resetTokenHash = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    user.passwordResetTokenHash = resetTokenHash;
    user.passwordResetExpires = new Date(
      Date.now() + 60 * 60 * 1000
    );

    await user.save();

    const resetUrl =
      `${ENV.CLIENT_ORIGIN}/reset-password?token=${resetToken}`;

    try {
      await sendEmail({
        to: user.email,
        subject: 'Reset your NexusFlow password',
        text: `Use this link to reset your password: ${resetUrl}. It expires in one hour.`,
        html: `
          <h2>NexusFlow Password Reset</h2>
          <p>We received a request to reset your password.</p>
          <a href="${resetUrl}">Reset Password</a>
          <p>This link expires in one hour.</p>
          <p>If you did not request this, you can ignore this email.</p>
        `,
      });
    } catch (emailError) {
      user.passwordResetTokenHash = null;
      user.passwordResetExpires = null;
      await user.save();

      console.error(
        'Password reset email failed:',
        emailError.message
      );

      return res.status(503).json({
        error: 'Could not send password reset email. Please try again.',
      });
    }

    return res.json({ message });
  } catch (error) {
    console.error('Forgot password error:', error.message);

    return res.status(500).json({
      error: 'Could not process password reset request.',
    });
  }
}

// RESET PASSWORD
export async function resetPassword(req, res) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        error: 'Database is not available.',
      });
    }

    const { token, password } = req.body;

    if (
      typeof token !== 'string' ||
      !/^[a-f0-9]{64}$/i.test(token) ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({
        error: 'Invalid reset request.',
      });
    }

    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({
        error: 'Password must be between 8 and 128 characters.',
      });
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() },
      emailVerified: true,
    });

    if (!user) {
      return res.status(400).json({
        error: 'Reset link is invalid or expired. Please request a new one.',
      });
    }

    user.passwordHash = await bcrypt.hash(password, 12);

    user.passwordResetTokenHash = null;
    user.passwordResetExpires = null;

    await user.save();

    return res.json({
      message: 'Password reset successfully. You can now log in.',
    });
  } catch (error) {
    console.error('Reset password error:', error.message);

    return res.status(500).json({
      error: 'Could not reset password.',
    });
  }
}

// GET PROFILE
export async function getProfile(req, res) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        error: 'Database is not available.',
      });
    }

    const user = await User.findById(req.user.userId).select(
      'name email role factoryId emailVerified createdAt'
    );

    if (!user) {
      return res.status(404).json({
        error: 'User not found.',
      });
    }

    return res.json({
      message: 'Profile fetched successfully.',
      user,
    });
  } catch (error) {
    console.error('Get profile error:', error.message);

    return res.status(500).json({
      error: 'Could not fetch profile.',
    });
  }
}

// UPDATE PROFILE
export async function updateProfile(req, res) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        error: 'Database is not available.',
      });
    }

    const { name } = req.body;

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        error: 'Name is required.',
      });
    }

    if (name.trim().length > 100) {
      return res.status(400).json({
        error: 'Name cannot exceed 100 characters.',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { name: name.trim() },
      {
        new: true,
        runValidators: true,
      }
    ).select('name email role factoryId emailVerified');

    if (!user) {
      return res.status(404).json({
        error: 'User not found.',
      });
    }

    return res.json({
      message: 'Profile updated successfully.',
      user,
    });
  } catch (error) {
    console.error('Update profile error:', error.message);

    return res.status(500).json({
      error: 'Could not update profile.',
    });
  }
}

// CHANGE PASSWORD
export async function changePassword(req, res) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        error: 'Database is not available.',
      });
    }

    const { currentPassword, newPassword } = req.body;

    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      !currentPassword ||
      !newPassword
    ) {
      return res.status(400).json({
        error: 'Current password and new password are required.',
      });
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({
        error: 'New password must be between 8 and 128 characters.',
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        error: 'New password must be different from current password.',
      });
    }

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        error: 'User not found.',
      });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.passwordHash
    );

    if (!isMatch) {
      return res.status(400).json({
        error: 'Current password is incorrect.',
      });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);

    // Invalidate any outstanding password reset link
    user.passwordResetTokenHash = null;
    user.passwordResetExpires = null;

    await user.save();

    return res.json({
      message: 'Password changed successfully. Please log in again.',
    });
  } catch (error) {
    console.error('Change password error:', error.message);

    return res.status(500).json({
      error: 'Could not change password.',
    });
  }
}
