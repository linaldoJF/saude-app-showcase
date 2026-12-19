import { PrismaClient } from '@prisma/client';

// Evita múltiplas instâncias em ambiente de desenvolvimento (Hot Reload)
const globalForPrisma = global;

const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;
export { prisma };
