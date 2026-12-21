import express from 'express';
import User from '../models/User.js';
import { protect, adminOnly, generateToken, blacklistToken } from '../middleware/authMiddleware.js';
import { validateLogin } from '../middleware/validate.js';
import bcrypt from 'bcryptjs';

// Precomputed bcrypt hash of a random throwaway value, used only to keep
// login timing similar whether or not the email exists (no enumeration).
const DUMMY_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO7ZBkJqJqJqJqJqJqJqJqJqJqJqJqJqK';

const router = express.Router();

// SEED ROUTE REMOVED FOR PRODUCTION SECURITY

// ── POST /api/auth/login ──
router.post('/login', validateLogin, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
    const passwordOk = user
      ? await user.comparePassword(password)
      : await bcrypt.compare(password, DUMMY_HASH).catch(() => false);
    if (!user || !passwordOk) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = generateToken(user._id);

    // Set httpOnly cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
    });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
});

// ── POST /api/auth/register (admin only) ──
router.post('/register', protect, adminOnly, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const user = await User.create({ name, email, password, role });

    res.status(201).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
});

// ── GET /api/auth/verify ──
router.get('/verify', protect, (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

// ── POST /api/auth/logout ──
router.post('/logout', protect, (req, res) => {
  const token = req.headers.authorization?.split(' ')[1] || req.cookies?.token;
  if (token) blacklistToken(token);
  
  res.cookie('token', '', { 
    httpOnly: true, 
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/',
    expires: new Date(0) 
  });
  res.json({ message: 'Logged out successfully' });
});

// ── PUT /api/auth/change-password ──
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');

    // Restrict password change to primary admin
    if (user.email !== 'admin@hariramcars.com') {
      return res.status(403).json({ error: 'Password change is restricted to the primary admin account.' });
    }

    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error(error); res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
});

export default router;
