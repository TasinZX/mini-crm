import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';

export async function authMiddleware(req, res, next) {
  const token = req.cookies.token || req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // Load fresh user so role/workspace changes take effect immediately and
    // deleted users are rejected.
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, name: true, email: true, role: true, workspaceId: true, timezone: true }
    });
    if (!user) return res.status(401).json({ error: 'Invalid token' });

    req.user = user;
    req.userId = user.id;
    req.workspaceId = user.workspaceId;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// Guard a route to certain workspace roles (e.g. requireRole('OWNER', 'ADMIN')).
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to do that' });
    }
    next();
  };
}
