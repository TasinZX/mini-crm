# Mini CRM

A CRM built for small teams — agencies, startups and small businesses running 3–5 people. Shared contacts, real task management, and a pipeline your whole team works out of.

## Features

**Team workspaces** — Teammates share one set of data. Roles: `OWNER`, `ADMIN`, `MEMBER`. Every record is scoped to a workspace.

**Contacts** — Assign each contact to a teammate, filter by Mine / Everyone / person, plus search, statuses, tags and deal values.

**Tasks** — Due dates, priorities, assignees and contact links. Grouped into Overdue / Due Today / Upcoming. A contact's next follow-up is derived automatically from its earliest open task.

**Dashboard** — Open pipeline value, won value this month, your tasks due, a per-stage pipeline breakdown, and a team activity feed showing who did what.

**Pipeline** — Drag-and-drop board across `New → Contacted → Interested → Won / Lost`, with deal totals per stage.

**Team & Settings** — Add/remove teammates, manage roles, update your profile, password and workspace name.

## Tech stack

| Layer | Stack |
| --- | --- |
| Frontend | React 18, Vite, Tailwind CSS, React Router, dnd-kit |
| Backend | Node, Express, Prisma |
| Database | SQLite (swap the Prisma datasource for Postgres) |
| Auth | JWT in an httpOnly cookie, bcrypt hashing |

## Getting started

Requires Node 18+.

```bash
# 1. Install dependencies for both apps
npm run setup

# 2. Configure the server
cd server
cp .env.example .env      # then set a JWT_SECRET

# 3. Create the database and load sample data
npx prisma migrate dev
npm run seed
```

Then run the two apps in separate terminals:

```bash
npm run dev:server   # API on http://localhost:3001
npm run dev:client   # UI  on http://localhost:5173
```

Open http://localhost:5173.

### Demo logins

`npm run seed` creates a sample workspace ("Summit Home Services") with 12 contacts and a set of tasks:

| Email | Password | Role |
| --- | --- | --- |
| demo@minicrm.com | `Demo1234!` | Owner |
| sam@minicrm.com | `Demo1234!` | Admin |
| priya@minicrm.com | `Demo1234!` | Member |

## Project structure

```
client/          React app
  src/pages/     Dashboard, Contacts, ContactDetail, Pipeline, Tasks, Team, Settings
  src/context/   Auth + toast providers
  src/hooks/     Data fetching
server/
  routes/        auth, contacts, tasks, team, dashboard
  lib/           Prisma client, helpers, cron, email
  prisma/        Schema, migrations, seed
```

## Notes

- The SQLite database is not tracked in git. Recreate it any time with `npx prisma migrate dev && npm run seed`.
- Daily reminder emails use [Resend](https://resend.com). Without a real `RESEND_API_KEY`, the 8am cron logs the email to stdout instead of sending it.
- `nextFollowupAt` on a contact is denormalized from its tasks via `recomputeNextFollowup()` in `server/lib/helpers.js` — call it whenever a contact's tasks change.
