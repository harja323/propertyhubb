const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  const deleted = await p.booking.deleteMany({
    where: {
      OR: [
        { externalUid: 'booking-A@test.com' },
        { externalUid: 'booking-B@test.com' }
      ]
    }
  });
  console.log('? Berhasil menghapus ' + deleted.count + ' booking test.');
  await p.$disconnect();
})();
