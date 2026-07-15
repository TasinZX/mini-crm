import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma.js';
import { recomputeNextFollowup } from '../lib/helpers.js';

// Relative date helpers (based on "now" when the seed runs)
const now = new Date();
const at = (days, hour = 10) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour, 0, 0);
  return d;
};

async function main() {
  console.log('Seeding database...');

  // Fresh start
  await prisma.task.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.user.deleteMany();
  await prisma.workspace.deleteMany();

  const passwordHash = await bcrypt.hash('Demo1234!', 10);

  const workspace = await prisma.workspace.create({ data: { name: 'Summit Home Services' } });

  const owner = await prisma.user.create({
    data: { name: 'Demo Owner', email: 'demo@minicrm.com', passwordHash, role: 'OWNER', workspaceId: workspace.id }
  });
  const sam = await prisma.user.create({
    data: { name: 'Sam Rivera', email: 'sam@minicrm.com', passwordHash, role: 'ADMIN', workspaceId: workspace.id }
  });
  const priya = await prisma.user.create({
    data: { name: 'Priya Nair', email: 'priya@minicrm.com', passwordHash, role: 'MEMBER', workspaceId: workspace.id }
  });

  const members = [owner, sam, priya];

  const contactSeeds = [
    { name: 'Marcus Bell', businessName: 'Bell Contracting', phone: '+15125550142', email: 'marcus@bellcontracting.com', status: 'INTERESTED', dealValue: 12500, source: 'Referral', tags: ['roofing', 'commercial'], assignee: owner, followupDays: -2 },
    { name: 'Elena Vasquez', businessName: 'Vasquez Interiors', phone: '+13105550188', email: 'elena@vasquezinteriors.com', status: 'CONTACTED', dealValue: 6800, source: 'Website', tags: ['remodel'], assignee: sam, followupDays: 0 },
    { name: 'Tom Nguyen', businessName: 'Nguyen Property Group', phone: '+14085550199', email: 'tom@nguyenproperties.com', status: 'NEW', dealValue: 21000, source: 'Google Ads', tags: ['commercial', 'high-value'], assignee: priya, followupDays: 1 },
    { name: 'Rachel Adams', businessName: 'Adams Family Home', phone: '+12145550110', email: 'rachel.adams@gmail.com', status: 'WON', dealValue: 8400, source: 'Referral', tags: ['residential'], assignee: sam, followupDays: null },
    { name: 'David Okoro', businessName: 'Okoro Developments', phone: '+16465550177', email: 'david@okorodev.com', status: 'INTERESTED', dealValue: 45000, source: 'Trade Show', tags: ['commercial', 'high-value'], assignee: owner, followupDays: 3 },
    { name: 'Linda Park', businessName: null, phone: '+12065550133', email: 'lindapark@outlook.com', status: 'CONTACTED', dealValue: 3200, source: 'Facebook', tags: ['residential'], assignee: priya, followupDays: -1 },
    { name: 'Carlos Mendes', businessName: 'Mendes & Sons', phone: '+13055550166', email: 'carlos@mendesandsons.com', status: 'NEW', dealValue: null, source: 'Cold Call', tags: [], assignee: owner, followupDays: 5 },
    { name: 'Grace Liu', businessName: 'Liu Realty', phone: '+17735550144', email: 'grace@liurealty.com', status: 'WON', dealValue: 15600, source: 'Referral', tags: ['commercial'], assignee: owner, followupDays: null },
    { name: 'James Whitfield', businessName: 'Whitfield Estates', phone: '+16175550155', email: 'james@whitfieldestates.com', status: 'LOST', dealValue: 9000, source: 'Website', tags: ['residential'], assignee: sam, followupDays: null },
    { name: 'Nadia Hassan', businessName: 'Hassan Cafe', phone: '+14155550122', email: 'nadia@hassancafe.com', status: 'INTERESTED', dealValue: 5400, source: 'Walk-in', tags: ['small-business'], assignee: priya, followupDays: 2 },
    { name: 'Peter Schmidt', businessName: 'Schmidt Logistics', phone: '+13125550188', email: 'peter@schmidtlogistics.com', status: 'CONTACTED', dealValue: 28000, source: 'LinkedIn', tags: ['commercial', 'high-value'], assignee: sam, followupDays: 7 },
    { name: 'Aisha Bello', businessName: null, phone: '+19175550101', email: 'aisha.bello@gmail.com', status: 'NEW', dealValue: 2100, source: 'Instagram', tags: ['residential'], assignee: priya, followupDays: -3 }
  ];

  for (const s of contactSeeds) {
    const contact = await prisma.contact.create({
      data: {
        workspaceId: workspace.id,
        assignedToId: s.assignee.id,
        name: s.name,
        businessName: s.businessName,
        phone: s.phone,
        email: s.email,
        status: s.status,
        dealValue: s.dealValue,
        source: s.source,
        tags: JSON.stringify(s.tags),
        lastContactedAt: s.status === 'NEW' ? null : at(-Math.ceil(Math.random() * 10)),
        createdAt: at(-Math.ceil(Math.random() * 30))
      }
    });

    await prisma.activity.create({
      data: { workspaceId: workspace.id, contactId: contact.id, userId: s.assignee.id, type: 'contact_created', description: `Created contact "${contact.name}"`, createdAt: contact.createdAt }
    });

    if (s.status === 'WON') {
      await prisma.activity.create({
        data: { workspaceId: workspace.id, contactId: contact.id, userId: s.assignee.id, type: 'status_changed', description: 'Deal won 🎉', createdAt: at(-2) }
      });
    }

    // Open follow-up task drives nextFollowupAt
    if (s.followupDays !== null) {
      await prisma.task.create({
        data: {
          workspaceId: workspace.id,
          contactId: contact.id,
          assignedToId: s.assignee.id,
          createdById: s.assignee.id,
          title: `Follow up with ${s.name.split(' ')[0]}`,
          dueAt: at(s.followupDays),
          priority: s.dealValue && s.dealValue > 20000 ? 'HIGH' : 'MEDIUM'
        }
      });
    }
  }

  // A couple of standalone / extra tasks
  const marcus = await prisma.contact.findFirst({ where: { name: 'Marcus Bell' } });
  await prisma.task.create({
    data: { workspaceId: workspace.id, contactId: marcus.id, assignedToId: owner.id, createdById: owner.id, title: 'Send updated quote for warehouse roof', dueAt: at(0, 14), priority: 'HIGH' }
  });
  await prisma.task.create({
    data: { workspaceId: workspace.id, assignedToId: owner.id, createdById: owner.id, title: 'Order new sample kit for showroom', dueAt: at(4), priority: 'LOW' }
  });

  // A few notes on contacts
  const david = await prisma.contact.findFirst({ where: { name: 'David Okoro' } });
  await prisma.activity.create({
    data: { workspaceId: workspace.id, contactId: david.id, userId: owner.id, type: 'note_added', description: 'Wants a full proposal for the 3-building complex. Budget confirmed. Decision by end of month.', createdAt: at(-1) }
  });

  // Recompute denormalized follow-up dates
  const allContacts = await prisma.contact.findMany({ where: { workspaceId: workspace.id }, select: { id: true } });
  for (const c of allContacts) await recomputeNextFollowup(c.id);

  console.log('Seed complete.');
  console.log('Login: demo@minicrm.com / Demo1234!  (owner)');
  console.log('       sam@minicrm.com  / Demo1234!  (admin)');
  console.log('       priya@minicrm.com / Demo1234! (member)');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
