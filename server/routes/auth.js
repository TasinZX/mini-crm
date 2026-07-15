import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';
import { isValidEmail } from '../lib/helpers.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

function setTokenCookie(res, userId) {
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
  return token;
}

// Shape the current-user payload the client relies on everywhere.
async function meResponse(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true, name: true, email: true, role: true, timezone: true,
      workspace: {
        select: {
          id: true, name: true,
          members: {
            select: { id: true, name: true, email: true, role: true },
            orderBy: { createdAt: 'asc' }
          }
        }
      }
    }
  });
  return user;
}

// POST /api/auth/register  — creates a new workspace with this user as OWNER
router.post('/register', async (req, res) => {
  try {
    let { name, email, password, businessName } = req.body;
    name = name?.trim();
    email = email?.trim().toLowerCase();

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const workspaceName = businessName?.trim() || `${name.split(' ')[0]}'s Workspace`;

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: 'OWNER',
        workspace: { create: { name: workspaceName } }
      }
    });

    setTokenCookie(res, user.id);
    res.status(201).json({ user: await meResponse(user.id) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    let { email, password } = req.body;
    email = email?.trim().toLowerCase();
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' });

    setTokenCookie(res, user.id);
    res.json({ user: await meResponse(user.id) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});

// GET /api/auth/me
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await meResponse(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/auth/me  — update own profile (name, timezone) or password
router.patch('/me', authMiddleware, async (req, res) => {
  try {
    const { name, timezone, currentPassword, newPassword } = req.body;
    const data = {};

    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ error: 'Name cannot be empty' });
      data.name = name.trim();
    }
    if (timezone !== undefined) data.timezone = timezone;

    if (newPassword) {
      if (newPassword.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters' });
      const me = await prisma.user.findUnique({ where: { id: req.userId } });
      const ok = await bcrypt.compare(currentPassword || '', me.passwordHash);
      if (!ok) return res.status(400).json({ error: 'Current password is incorrect' });
      data.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    await prisma.user.update({ where: { id: req.userId }, data });
    res.json({ user: await meResponse(req.userId) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
