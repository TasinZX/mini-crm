import express from 'express';
import prisma from '../lib/prisma.js';

const router = express.Router();

const OPEN_STAGES = ['NEW', 'CONTACTED', 'INTERESTED'];

router.get('/', async (req, res) => {
  try {
    const workspaceId = req.workspaceId;
    const userId = req.userId;
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startTomorrow = new Date(startToday);
    startTomorrow.setDate(startTomorrow.getDate() + 1);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalContacts,
      activeLeads,
      wonThisMonth,
      openContacts,
      wonThisMonthAgg,
      myTasksDueToday,
      myOpenTasks,
      recentActivity,
      pipelineGroups
    ] = await Promise.all([
      prisma.contact.count({ where: { workspaceId } }),

      prisma.contact.count({ where: { workspaceId, status: { in: ['CONTACTED', 'INTERESTED'] } } }),

      prisma.contact.count({ where: { workspaceId, status: 'WON', updatedAt: { gte: monthStart } } }),

      // For weighted/open pipeline value
      prisma.contact.aggregate({
        where: { workspaceId, status: { in: OPEN_STAGES } },
        _sum: { dealValue: true }
      }),

      prisma.contact.aggregate({
        where: { workspaceId, status: 'WON', updatedAt: { gte: monthStart } },
        _sum: { dealValue: true }
      }),

      prisma.task.findMany({
        where: { workspaceId, assignedToId: userId, completed: false, dueAt: { lt: startTomorrow } },
        orderBy: { dueAt: 'asc' },
        include: { contact: { select: { id: true, name: true, businessName: true, status: true } } }
      }),

      prisma.task.count({ where: { workspaceId, assignedToId: userId, completed: false } }),

      prisma.activity.findMany({
        where: { workspaceId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          contact: { select: { id: true, name: true } },
          user: { select: { id: true, name: true } }
        }
      }),

      prisma.contact.groupBy({
        by: ['status'],
        where: { workspaceId },
        _count: { _all: true },
        _sum: { dealValue: true }
      })
    ]);

    const pipeline = ['NEW', 'CONTACTED', 'INTERESTED', 'WON', 'LOST'].map(status => {
      const g = pipelineGroups.find(x => x.status === status);
      return { status, count: g?._count._all || 0, value: g?._sum.dealValue || 0 };
    });

    res.json({
      stats: {
        totalContacts,
        activeLeads,
        wonThisMonth,
        pipelineValue: openContacts._sum.dealValue || 0,
        wonValueThisMonth: wonThisMonthAgg._sum.dealValue || 0,
        myOpenTasks,
        myTasksDueToday: myTasksDueToday.length
      },
      myTasksDueToday,
      recentActivity,
      pipeline
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
