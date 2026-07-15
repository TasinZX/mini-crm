import prisma from './prisma.js';

// SQLite stores tags as a JSON string — parse on read, stringify on write.
export function parseTags(contact) {
  if (!contact) return contact;
  try { contact.tags = JSON.parse(contact.tags || '[]'); } catch { contact.tags = []; }
  return contact;
}

export function logActivity(workspaceId, contactId, userId, type, description) {
  return prisma.activity.create({
    data: { workspaceId, contactId: contactId || null, userId: userId || null, type, description }
  });
}

// A contact's `nextFollowupAt` is denormalized from its earliest incomplete,
// dated task. Recompute it whenever that contact's tasks change so the
// contacts table, dashboard and reminders stay in sync without extra joins.
export async function recomputeNextFollowup(contactId) {
  if (!contactId) return;
  const next = await prisma.task.findFirst({
    where: { contactId, completed: false, dueAt: { not: null } },
    orderBy: { dueAt: 'asc' },
    select: { dueAt: true }
  });
  await prisma.contact.update({
    where: { id: contactId },
    data: { nextFollowupAt: next?.dueAt ?? null }
  });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_RE.test(email.trim());
}
