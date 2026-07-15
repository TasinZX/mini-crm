import express from 'express';
import prisma from '../lib/prisma.js';
import { parseTags, logActivity } from '../lib/helpers.js';

const router = express.Router();

const ASSIGNEE_SELECT = { select: { id: true, name: true, email: true } };

// GET /api/contacts
router.get('/', async (req, res) => {
  try {
    const { search = '', status, assignee, sort = 'recent', page = 1, limit = 50 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {
      workspaceId: req.workspaceId,
      ...(status && status !== 'ALL' ? { status } : {}),
      ...(assignee && assignee !== 'all'
        ? { assignedToId: assignee === 'me' ? req.userId : assignee }
        : {}),
      ...(search ? {
        OR: [
          { name: { contains: search } },
          { email: { contains: search } },
          { phone: { contains: search } },
          { businessName: { contains: search } }
        ]
      } : {})
    };

    const orderBy =
      sort === 'name' ? { name: 'asc' } :
      sort === 'value' ? { dealValue: 'desc' } :
      sort === 'followup' ? { nextFollowupAt: 'asc' } :
      { updatedAt: 'desc' };

    const [contacts, total] = await Promise.all([
      prisma.contact.findMany({
        where, orderBy, skip, take: Number(limit),
        include: { assignedTo: ASSIGNEE_SELECT }
      }),
      prisma.contact.count({ where })
    ]);

    res.json({ contacts: contacts.map(parseTags), total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Ensure an assignee id, if provided, actually belongs to this workspace.
async function resolveAssignee(assignedToId, workspaceId, fallbackUserId) {
  if (assignedToId === null) return null;
  if (assignedToId === undefined) return fallbackUserId ?? undefined;
  const member = await prisma.user.findFirst({
    where: { id: assignedToId, workspaceId },
    select: { id: true }
  });
  return member ? member.id : null;
}

// POST /api/contacts
router.post('/', async (req, res) => {
  try {
    const { name, phone, email, businessName, status, tags, dealValue, source, assignedToId } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });

    const assignee = await resolveAssignee(assignedToId, req.workspaceId, req.userId);

    const contact = await prisma.contact.create({
      data: {
        workspaceId: req.workspaceId,
        assignedToId: assignee ?? null,
        name: name.trim(),
        phone: phone?.trim() || null,
        email: email?.trim() || null,
        businessName: businessName?.trim() || null,
        status: status || 'NEW',
        tags: JSON.stringify(Array.isArray(tags) ? tags : []),
        dealValue: dealValue === '' || dealValue == null ? null : Number(dealValue),
        source: source?.trim() || null
      },
      include: { assignedTo: ASSIGNEE_SELECT }
    });

    await logActivity(req.workspaceId, contact.id, req.userId, 'contact_created', `Created contact "${contact.name}"`);
    res.status(201).json({ contact: parseTags(contact) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/contacts/:id
router.get('/:id', async (req, res) => {
  try {
    const contact = await prisma.contact.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId },
      include: { assignedTo: ASSIGNEE_SELECT }
    });
    if (!contact) return res.status(404).json({ error: 'Contact not found' });
    res.json({ contact: parseTags(contact) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/contacts/:id
router.put('/:id', async (req, res) => {
  try {
    const existing = await prisma.contact.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId }
    });
    if (!existing) return res.status(404).json({ error: 'Contact not found' });

    const { name, phone, email, businessName, status, tags, dealValue, source, assignedToId } = req.body;

    const data = {
      ...(name !== undefined ? { name: name.trim() } : {}),
      ...(phone !== undefined ? { phone: phone?.trim() || null } : {}),
      ...(email !== undefined ? { email: email?.trim() || null } : {}),
      ...(businessName !== undefined ? { businessName: businessName?.trim() || null } : {}),
      ...(tags !== undefined ? { tags: JSON.stringify(Array.isArray(tags) ? tags : []) } : {}),
      ...(dealValue !== undefined ? { dealValue: dealValue === '' || dealValue == null ? null : Number(dealValue) } : {}),
      ...(source !== undefined ? { source: source?.trim() || null } : {})
    };

    if (assignedToId !== undefined) {
      const assignee = await resolveAssignee(assignedToId, req.workspaceId, null);
      data.assignedToId = assignee ?? null;
      if ((existing.assignedToId || null) !== (data.assignedToId || null)) {
        const member = data.assignedToId
          ? await prisma.user.findUnique({ where: { id: data.assignedToId }, select: { name: true } })
          : null;
        await logActivity(req.workspaceId, existing.id, req.userId, 'assigned',
          member ? `Assigned to ${member.name}` : 'Unassigned');
      }
    }

    if (status && status !== existing.status) {
      data.status = status;
      data.lastContactedAt = new Date();
      let desc = `Status changed to ${status.charAt(0) + status.slice(1).toLowerCase()}`;
      if (status === 'WON') desc = 'Deal won 🎉';
      if (status === 'LOST') desc = 'Marked as lost';
      await logActivity(req.workspaceId, existing.id, req.userId, 'status_changed', desc);
    }

    const contact = await prisma.contact.update({
      where: { id: req.params.id },
      data,
      include: { assignedTo: ASSIGNEE_SELECT }
    });
    res.json({ contact: parseTags(contact) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/contacts/:id
router.delete('/:id', async (req, res) => {
  try {
    const existing = await prisma.contact.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId }
    });
    if (!existing) return res.status(404).json({ error: 'Contact not found' });
    await prisma.contact.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/contacts/:id/activities
router.get('/:id/activities', async (req, res) => {
  try {
    const contact = await prisma.contact.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId }
    });
    if (!contact) return res.status(404).json({ error: 'Contact not found' });
    const activities = await prisma.activity.findMany({
      where: { contactId: req.params.id },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, name: true } } }
    });
    res.json({ activities });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/contacts/:id/notes
router.post('/:id/notes', async (req, res) => {
  try {
    const contact = await prisma.contact.findFirst({
      where: { id: req.params.id, workspaceId: req.workspaceId }
    });
    if (!contact) return res.status(404).json({ error: 'Contact not found' });
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: 'Note text is required' });
    const activity = await logActivity(req.workspaceId, contact.id, req.userId, 'note_added', text.trim());
    res.status(201).json({ activity });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
