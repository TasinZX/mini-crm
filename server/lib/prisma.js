import { PrismaClient } from '@prisma/client';

// Single shared Prisma client for the whole server process.
// (Avoids exhausting the SQLite connection pool with one client per route file.)
const prisma = global.__prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') global.__prisma = prisma;

export default prisma;
