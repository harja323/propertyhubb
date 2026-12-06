require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

(async () => {
  console.log('---------------------------------------');
  console.log('  CEK OTA SOURCES & BOOKINGS');
  console.log('---------------------------------------');

  const otas = await p.otaSource.findMany({
    include: { unit: { select: { name: true } } },
    orderBy: { id: 'asc' },
  });

  console.log('\nOTA Sources: ' + otas.length);
  for (const ota of otas) {
    console.log('');
    console.log('  [' + ota.id + '] ' + ota.platform + ' · Unit ' + ota.unit.name);
    console.log('      URL Import: ' + (ota.importUrl || '(kosong)'));
    console.log('      Import Enabled: ' + ota.importEnabled);
    console.log('      Connection Type: ' + ota.connectionType);
    console.log('      Last Sync: ' + (ota.lastSyncedAt || 'never'));
    console.log('      Last Status: ' + ota.lastSyncStatus);
    console.log('      Last Message: ' + (ota.lastSyncMessage || '-'));
    console.log('      Fail Count: ' + ota.syncFailCount);
  }

  const bookings = await p.booking.findMany({
    include: { unit: { select: { name: true } } },
    orderBy: { checkIn: 'asc' },
  });

  console.log('\n---------------------------------------');
  console.log('Bookings di Database: ' + bookings.length);
  for (const b of bookings) {
    console.log('  [id=' + b.id + '] ' + b.source + ' · Unit ' + b.unit.name + ' · ' + b.checkIn.toISOString().slice(0,10) + ' ? ' + b.checkOut.toISOString().slice(0,10) + ' · ' + b.status);
  }

  await p.$disconnect();
})();
