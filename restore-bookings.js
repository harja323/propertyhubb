const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  // Cari booking yang di-cancel oleh sistem (bukan oleh tamu asli)
  const affected = await p.booking.updateMany({
    where: {
      status: 'cancelled',
      notes: { contains: '[Auto-cancel] Missing from iCal' }
    },
    data: {
      status: 'booked',
      notes: null // Hapus catatan auto-cancel
    }
  });
  console.log('? Berhasil memulihkan ' + affected.count + ' booking asli.');
  await p.$disconnect();
})();
