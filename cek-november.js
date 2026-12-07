require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

(async () => {
  console.log('-------------------------------------------');
  console.log('  DATA BOOKING BULAN NOVEMBER 2026');
  console.log('-------------------------------------------');

  const start = new Date('2026-11-01T00:00:00Z');
  const end = new Date('2026-11-30T23:59:59Z');

  // Logika Kalender: Cari yang overlap dengan bulan November
  const bookings = await p.booking.findMany({
    where: {
      status: { not: 'cancelled' },
      checkIn: { lte: end },
      checkOut: { gte: start }
    },
    orderBy: { checkIn: 'asc' },
    include: { unit: true }
  });

  console.log('Total ditemukan: ' + bookings.length + ' booking\n');

  bookings.forEach(function(b, i) {
    const ci = b.checkIn.toISOString().slice(0, 10);
    const co = b.checkOut.toISOString().slice(0, 10);
    console.log((i+1) + '. Unit ' + b.unit.name + ' | ' + b.source + ' | ' + ci + ' -> ' + co + ' | Status: ' + b.status);
  });

  await p.$disconnect();
})();
