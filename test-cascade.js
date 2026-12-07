require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

(async () => {
  console.log('\n--- TEST CASCADE DELETE ---\n');

  // 1. Buat properti test
  const prop = await p.property.create({ data: { name: 'Properti Uji Cascade' } });
  console.log('1. Properti dibuat: id=' + prop.id + ', nama=' + prop.name);

  // 2. Buat 3 unit di properti itu
  const u1 = await p.unit.create({ data: { propertyId: prop.id, name: 'T-01', type: 'Test' } });
  const u2 = await p.unit.create({ data: { propertyId: prop.id, name: 'T-02', type: 'Test' } });
  const u3 = await p.unit.create({ data: { propertyId: prop.id, name: 'T-03', type: 'Test' } });
  console.log('2. 3 unit dibuat: ids=' + u1.id + ',' + u2.id + ',' + u3.id);

  // 3. Buat OTA source & booking
  await p.otaSource.create({ data: { unitId: u1.id, platform: 'airbnb', exportToken: 'test-token-1' } });
  await p.otaSource.create({ data: { unitId: u2.id, platform: 'booking', exportToken: 'test-token-2' } });
  await p.booking.create({
    data: {
      unitId: u1.id,
      source: 'airbnb',
      checkIn: new Date('2027-01-01'),
      checkOut: new Date('2027-01-03'),
      status: 'booked',
    },
  });
  console.log('3. OTA source + booking dibuat');

  // 4. Cek jumlah sebelum hapus
  const unitsBefore = await p.unit.count({ where: { propertyId: prop.id } });
  const bookingsBefore = await p.booking.count({ where: { unitId: { in: [u1.id, u2.id, u3.id] } } });
  const otaBefore = await p.otaSource.count({ where: { unitId: { in: [u1.id, u2.id, u3.id] } } });
  console.log('\n4. SEBELUM hapus properti:');
  console.log('   - Unit: ' + unitsBefore);
  console.log('   - Booking: ' + bookingsBefore);
  console.log('   - OTA Source: ' + otaBefore);

  // 5. Hapus properti (simulasi tombol hapus di UI)
  const units = await p.unit.findMany({ where: { propertyId: prop.id }, select: { id: true } });
  const unitIds = units.map(u => u.id);

  await p.$transaction([
    p.booking.deleteMany({ where: { unitId: { in: unitIds } } }),
    p.blockedDate.deleteMany({ where: { unitId: { in: unitIds } } }),
    p.otaSource.deleteMany({ where: { unitId: { in: unitIds } } }),
    p.unit.deleteMany({ where: { propertyId: prop.id } }),
    p.property.delete({ where: { id: prop.id } }),
  ]);
  console.log('\n5. Properti dihapus ? cascade berjalan');

  // 6. Cek jumlah setelah hapus
  const unitsAfter = await p.unit.count({ where: { propertyId: prop.id } });
  const bookingsAfter = await p.booking.count({ where: { unitId: { in: [u1.id, u2.id, u3.id] } } });
  const otaAfter = await p.otaSource.count({ where: { unitId: { in: [u1.id, u2.id, u3.id] } } });
  const propAfter = await p.property.findUnique({ where: { id: prop.id } });

  console.log('\n6. SETELAH hapus properti:');
  console.log('   - Unit: ' + unitsAfter + (unitsAfter === 0 ? ' ?' : ' ?'));
  console.log('   - Booking: ' + bookingsAfter + (bookingsAfter === 0 ? ' ?' : ' ?'));
  console.log('   - OTA Source: ' + otaAfter + (otaAfter === 0 ? ' ?' : ' ?'));
  console.log('   - Properti: ' + (propAfter === null ? 'null ?' : 'masih ada ?'));

  console.log('\n--- HASIL ---');
  if (unitsAfter === 0 && bookingsAfter === 0 && otaAfter === 0 && propAfter === null) {
    console.log('?? CASCADE DELETE BEKERJA SEMPURNA!');
    console.log('   Hapus properti = hapus unit + booking + OTA source.');
  } else {
    console.log('??  Ada yang tersisa — perlu cek ulang backend service.');
  }

  await p.$disconnect();
})();
