import express from 'express';
import User from '../models/User.js';
import { protect, adminOnly, generateToken, blacklistToken } from '../middleware/authMiddleware.js';
import { validateLogin } from '../middleware/validate.js';
import bcrypt from 'bcryptjs';
import { generateTotpSecret, verifyTotp, generateRecoveryCodes, hashRecovery } from '../utils/totp.js';
import { verifyTurnstile } from '../middleware/turnstile.js';
import { logActivity } from '../utils/activity.js';

// Precomputed bcrypt hash of a random throwaway value, used only to keep
// login timing similar whether or not the email exists (no enumeration).
const DUMMY_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO7ZBkJqJqJqJqJqJqJqJqJqJqJqJqJqK';

const router = express.Router();

// SEED ROUTE REMOVED FOR PRODUCTION SECURITY

// ── POST /api/auth/login ──
router.post('/login', verifyTurnstile, validateLogin, async (req, res) => {
  try {
    const { email, password, totpCode } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password +totpSecret +recoveryCodeHashes');
    const passwordOk = user
      ? await user.comparePassword(password)
      : await bcrypt.compare(password, DUMMY_HASH).catch(() => false);
    if (!user || !passwordOk) {
      if (user) await logActivity({ user }, 'admin_login_failed', 'User', user._id, {}).catch(() => {});
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (user.totpEnabled) {
      const codeOk = verifyTotp(user.totpSecret, totpCode);
      let recoveryOk = false;
      if (!codeOk && totpCode) {
        const h = hashRecovery(totpCode);
        const idx = (user.recoveryCodeHashes || []).indexOf(h);
        if (idx >= 0) { recoveryOk = true; user.recoveryCodeHashes.splice(idx, 1); await user.save(); }
      }
      if (!codeOk && !recoveryOk) {
        return res.status(401).json({ error: totpCode ? 'Invalid authentication code' : 'Enter the 6-digit code from your authenticator app', totpRequired: true });
      }
    }
    const token = generateToken(user._id);
    await logActivity({user},'admin_login','User',user._id,{});

    // Set httpOnly cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      path: '/',
    });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role, totpEnabled: !!user.totpEnabled,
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
      role: req.user.role, totpEnabled: !!req.user.totpEnabled,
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

// ── Optional TOTP 2FA (default OFF; enabling requires verifying a code) ──
router.get('/2fa/status', protect, async (req,res)=>{
  const u=await User.findById(req.user._id);
  res.json({ totpEnabled: !!u?.totpEnabled });
});
router.post('/2fa/setup', protect, async (req,res)=>{
  try{
    const u=await User.findById(req.user._id).select('+password');
    if(u.totpEnabled) return res.status(400).json({error:'2FA is already enabled'});
    if(!(await u.comparePassword(req.body?.password||''))) return res.status(400).json({error:'Current password is incorrect'});
    const secret=generateTotpSecret();
    u.totpPendingSecret=secret; await u.save();
    const label=encodeURIComponent(`Hariram Motors:${u.email}`);
    res.json({ secret, otpauthUrl:`otpauth://totp/${label}?secret=${secret}&issuer=Hariram%20Motors&digits=6&period=30` });
  }catch(e){console.error(e);res.status(500).json({error:'Something went wrong. Please try again later.'});}
});
router.post('/2fa/enable', protect, async (req,res)=>{
  try{
    const u=await User.findById(req.user._id).select('+totpPendingSecret');
    if(!u.totpPendingSecret) return res.status(400).json({error:'Start 2FA setup first'});
    if(!verifyTotp(u.totpPendingSecret, req.body?.code)) return res.status(400).json({error:'Invalid authentication code'});
    const recoveryCodes=generateRecoveryCodes();
    u.totpSecret=u.totpPendingSecret; u.totpPendingSecret=undefined; u.totpEnabled=true;
    u.recoveryCodeHashes=recoveryCodes.map(hashRecovery);
    await u.save();
    res.json({ totpEnabled:true, recoveryCodes });
  }catch(e){console.error(e);res.status(500).json({error:'Something went wrong. Please try again later.'});}
});
router.post('/2fa/disable', protect, async (req,res)=>{
  try{
    const u=await User.findById(req.user._id).select('+password +totpSecret');
    if(!(await u.comparePassword(req.body?.password||''))) return res.status(400).json({error:'Current password is incorrect'});
    if(u.totpEnabled && !verifyTotp(u.totpSecret, req.body?.code)) return res.status(400).json({error:'Invalid authentication code'});
    u.totpEnabled=false; u.totpSecret=undefined; u.totpPendingSecret=undefined; u.recoveryCodeHashes=[];
    await u.save();
    res.json({ totpEnabled:false });
  }catch(e){console.error(e);res.status(500).json({error:'Something went wrong. Please try again later.'});}
});

export default router;
