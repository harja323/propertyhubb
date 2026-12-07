const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
console.log('Prisma Client OK');
p.$disconnect();
