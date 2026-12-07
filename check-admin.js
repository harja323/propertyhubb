const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  const users = await p.user.findMany({ select: { id: true, email: true, fullName: true, role: true, status: true, createdAt: true } });
  console.log(JSON.stringify(users, null, 2));
  await p.$disconnect();
})();
