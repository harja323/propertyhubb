require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

(async () => {
  console.log('---------------------------------------');
  console.log('  CEK OTA BOOKING.COM');
  console.log('---------------------------------------');

  const bookings = await p.otaSource.findMany({
    where: { platform: 'booking' },
    include: { unit: true }
  });

  if (bookings.length === 0) {
    console.log('? Tidak ada data Booking.com di database sama sekali.');
  }

  for (const b of bookings) {
    console.log('\n[ID=' + b.id + '] Unit: ' + b.unit.name);
    console.log('  URL Import   : ' + (b.importUrl ? b.importUrl : '? (KOSONG)'));
    console.log('  Import Enabled: ' + (b.importEnabled ? '? true' : '? false'));
    console.log('  Connection   : ' + b.connectionType);
    console.log('  Last Status  : ' + b.lastSyncStatus);
    console.log('  Last Message : ' + (b.lastSyncMessage || '-'));
  }
  
  await p.$disconnect();
})();
