import cron from 'node-cron';
import prisma from './prisma.js';
import { sendReminderEmail } from './email.js';

// Every morning at 8:00 AM server time, email each teammate the tasks
// assigned to them that are due today (or overdue and still open).
export function startDailyReminders() {
  cron.schedule('0 8 * * *', async () => {
    console.log('Running daily task reminder emails...');
    try {
      const now = new Date();
      const startTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

      const users = await prisma.user.findMany({
        include: {
          assignedTasks: {
            where: { completed: false, dueAt: { not: null, lt: startTomorrow } },
            orderBy: { dueAt: 'asc' },
            include: { contact: { select: { name: true, businessName: true } } }
          }
        }
      });

      for (const user of users) {
        if (user.assignedTasks.length > 0) {
          await sendReminderEmail(user, user.assignedTasks);
          console.log(`Sent reminder to ${user.email} for ${user.assignedTasks.length} task(s)`);
        }
      }
    } catch (err) {
      console.error('Daily reminder cron error:', err);
    }
  });

  console.log('Daily task reminder cron scheduled for 8:00 AM');
}
