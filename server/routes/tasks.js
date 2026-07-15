import express from 'express';
import prisma from '../lib/prisma.js';
import { logActivity, recomputeNextFollowup } from '../lib/helpers.js';

const router = express.Router();

const CONTACT_SELECT = { select: { id: true, name: true, businessName: true, status: true } };
const ASSIGNEE_SELECT = { select: { id: true, name: true, email: true } };
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];

function dayBounds() {
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startTomorrow = new Date(startToday);
  startTomorrow.setDate(startTomorrow.getDate() + 1);
  return { startToday, startTomorrow };
}

// Confirm a contact belongs to this workspace; returns id or null.
async function validContactId(contactId, workspaceId) {
  if (!contactId) return null;
  const c = await prisma.contact.findFirst({ where: { id: contactId, workspaceId }, select: { id: true } });
  return c ? c.id : null;
}
async function validMemberId(userId, workspaceId) {
  if (!userId) return null;
  const u = await prisma.user.findFirst({ where: { id: userId, workspaceId }, select: { id: true } });
  return u ? u.id : null;
}

// GET /api/tasks?scope=me|all  — grouped into overdue / today / upcoming / noDate / completed
router.get('/', async (req, res) => {
  try {
    const { scope = 'all' } = req.query;
    const { startToday, startTomorrow } = dayBounds();
    const base = { workspaceId: req.workspaceId, ...(scope === 'me' ? { assignedToId: req.userId } : {}) };
    const include = { contact: CONTACT_SELECT, assignedTo: ASSIGNEE_SELECT };

    const [open, completed] = await Promise.all([
      prisma.task.findMany({
        where: { ...base, completed: false },
        orderBy: [{ dueAt: 'asc' }, { createdAt: 'asc' }],
        include
      }),
      prisma.task.findMany({
        where: { ...base, completed: true },
        orderBy: { completedAt: 'desc' },
        take: 25,
        include
      })
    ]);

    const overdue = [], today = [], upcoming = [], noDate = [];
    for (const t of open) {
      if (!t.dueAt) noDate.push(t);
      else if (t.dueAt < startToday) overdue.push(t);
      else if (t.dueAt < startTomorrow) today.push(t);
      else upcoming.push(t);
    }

    res.json({ overdue, today, upcoming, noDate, completed, openCount: open.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/tasks
router.post('/', async (req, res) => {
  try {
    const { title, dueAt, priority, contactId, assignedToId } = req.body;
    if (!title?.trim()) return res.status(400).json({ error: 'Task title is required' });

    const linkedContact = await validContactId(contactId, req.workspaceId);
    const assignee = assignedToId === undefined
      ? req.userId
      : (await validMemberId(assignedToId, req.workspaceId));

    const task = await prisma.task.create({
      data: {
        workspaceId: req.workspaceId,
        title: title.trim(),
        dueAt: dueAt ? new Date(dueAt) : null,
        priority: PRIORITIES.includes(priority) ? priority : 'MEDIUM',
        contactId: linkedContact,
        assignedToId: assignee,
        createdById: req.userId
      },
      include: { contact: CONTACT_SELECT, assignedTo: ASSIGNEE_SELECT }
    });

    if (linkedContact) {
      await logActivity(req.workspaceId, linkedContact, req.userId, 'task_created', `Task: ${task.title}`);
      await recomputeNextFollowup(linkedContact);
    }

    res.status(201).json({ task });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/tasks/contact/:contactId  — tasks for one contact
router.get('/contact/:contactId', async (req, res) => {
  try {
    const contactId = await validContactId(req.params.contactId, req.workspaceId);
    if (!contactId) return res.status(404).json({ error: 'Contact not found' });
    const tasks = await prisma.task.findMany({
      where: { contactId },
      orderBy: [{ completed: 'asc' }, { dueAt: 'asc' }, { createdAt: 'desc' }],
      include: { assignedTo: ASSIGNEE_SELECT }
    });
    res.json({ tasks });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/tasks/:id
router.patch('/:id', async (req, res) => {
  try {
    const existing = await prisma.task.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId }
    });
    if (!existing) return res.status(404).json({ error: 'Task not found' });

    const { title, dueAt, priority, completed, contactId, assignedToId } = req.body;
    const data = {};

    if (title !== undefined) {
      if (!title.trim()) return res.status(400).json({ error: 'Task title is required' });
      data.title = title.trim();
    }
    if (dueAt !== undefined) data.dueAt = dueAt ? new Date(dueAt) : null;
    if (priority !== undefined && PRIORITIES.includes(priority)) data.priority = priority;
    if (contactId !== undefined) data.contactId = await validContactId(contactId, req.workspaceId);
    if (assignedToId !== undefined) data.assignedToId = await validMemberId(assignedToId, req.workspaceId);

    if (completed !== undefined && completed !== existing.completed) {
      data.completed = completed;
      data.completedAt = completed ? new Date() : null;
      if (existing.contactId) {
        await logActivity(req.workspaceId, existing.contactId, req.userId,
          'task_completed', completed ? `Completed task: ${existing.title}` : `Reopened task: ${existing.title}`);
      }
    }

    const task = await prisma.task.update({
      where: { id: req.params.id },
      data,
      include: { contact: CONTACT_SELECT, assignedTo: ASSIGNEE_SELECT }
    });

    // Follow-up dates may have shifted on the old and/or new contact.
    const affected = new Set([existing.contactId, task.contactId].filter(Boolean));
    for (const cid of affected) await recomputeNextFollowup(cid);

    res.json({ task });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', async (req, res) => {
  try {
    const existing = await prisma.task.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId }
    });
    if (!existing) return res.status(404).json({ error: 'Task not found' });
    await prisma.task.delete({ where: { id: req.params.id } });
    if (existing.contactId) await recomputeNextFollowup(existing.contactId);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
