import express from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma.js';
import { isValidEmail } from '../lib/helpers.js';
import { requireRole } from '../middleware/auth.js';

const router = express.Router();

const MEMBER_SELECT = {
  id: true, name: true, email: true, role: true, createdAt: true,
  _count: { select: { assignedContacts: true, assignedTasks: { where: { completed: false } } } }
};

// PATCH /api/team/workspace  — rename the workspace (owner only)
router.patch('/workspace', requireRole('OWNER'), async (req, res) => {
  try {
    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Workspace name is required' });
    const workspace = await prisma.workspace.update({
      where: { id: req.workspaceId },
      data: { name: name.trim() },
      select: { id: true, name: true }
    });
    res.json({ workspace });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/team/members
router.get('/members', async (req, res) => {
  try {
    const members = await prisma.user.findMany({
      where: { workspaceId: req.workspaceId },
      select: MEMBER_SELECT,
      orderBy: { createdAt: 'asc' }
    });
    res.json({ members });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/team/members  — owner/admin adds a teammate
router.post('/members', requireRole('OWNER', 'ADMIN'), async (req, res) => {
  try {
    let { name, email, password, role } = req.body;
    name = name?.trim();
    email = email?.trim().toLowerCase();

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    if (!isValidEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(400).json({ error: 'An account with this email already exists' });

    // Only an owner can mint another admin; otherwise new members are MEMBER.
    const newRole = role === 'ADMIN' && req.user.role === 'OWNER' ? 'ADMIN' : 'MEMBER';
    const passwordHash = await bcrypt.hash(password, 10);

    const member = await prisma.user.create({
      data: { name, email, passwordHash, role: newRole, workspaceId: req.workspaceId },
      select: MEMBER_SELECT
    });
    res.status(201).json({ member });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/team/members/:id  — change a member's role (owner only)
router.patch('/members/:id', requireRole('OWNER'), async (req, res) => {
  try {
    const { role } = req.body;
    if (!['ADMIN', 'MEMBER', 'OWNER'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    const target = await prisma.user.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId }
    });
    if (!target) return res.status(404).json({ error: 'Member not found' });

    // Never leave the workspace without an owner.
    if (target.role === 'OWNER' && role !== 'OWNER') {
      const owners = await prisma.user.count({ where: { workspaceId: req.workspaceId, role: 'OWNER' } });
      if (owners <= 1) return res.status(400).json({ error: 'A workspace must have at least one owner' });
    }

    const member = await prisma.user.update({
      where: { id: req.params.id }, data: { role }, select: MEMBER_SELECT
    });
    res.json({ member });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/team/members/:id  — remove a teammate (owner/admin)
router.delete('/members/:id', requireRole('OWNER', 'ADMIN'), async (req, res) => {
  try {
    if (req.params.id === req.userId) {
      return res.status(400).json({ error: 'You cannot remove yourself' });
    }
    const target = await prisma.user.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId }
    });
    if (!target) return res.status(404).json({ error: 'Member not found' });
    if (target.role === 'OWNER') return res.status(400).json({ error: 'You cannot remove the workspace owner' });

    // Their assigned contacts/tasks fall back to unassigned (onDelete: SetNull).
    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
