require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

(async () => {
  console.log('-------------------------------');
  console.log('  BERSIHKAN PROPERTI SOFT-DELETE');
  console.log('-------------------------------');

  const softDeleted = await p.property.findMany({ where: { status: 'deleted' } });
  console.log('Ditemukan: ' + softDeleted.length + ' properti soft-deleted');

  if (softDeleted.length === 0) {
    console.log('Tidak ada yang perlu dibersihkan.');
  } else {
    for (const prop of softDeleted) {
      // Cek apakah masih ada unit (harusnya 0)
      const unitCount = await p.unit.count({ where: { propertyId: prop.id } });
      console.log('  Hapus: id=' + prop.id + ' name=' + prop.name + ' (unit: ' + unitCount + ')');
      await p.property.delete({ where: { id: prop.id } });
    }
    console.log('');
    console.log('? ' + softDeleted.length + ' properti dihapus permanen.');
  }

  // Verifikasi final
  console.log('');
  console.log('-------------------------------');
  console.log('  VERIFIKASI');
  console.log('-------------------------------');
  const finalProps = await p.property.count();
  const finalUnits = await p.unit.count();
  const finalBookings = await p.booking.count();
  const finalOta = await p.otaSource.count();
  const finalUsers = await p.user.count();

  console.log('Properties : ' + finalProps + (finalProps === 0 ? ' ?' : ''));
  console.log('Units      : ' + finalUnits + (finalUnits === 0 ? ' ?' : ''));
  console.log('Bookings   : ' + finalBookings + (finalBookings === 0 ? ' ?' : ''));
  console.log('OTA Sources: ' + finalOta + (finalOta === 0 ? ' ?' : ''));
  console.log('Users      : ' + finalUsers + ' (admin tetap ada)');

  if (finalProps === 0 && finalUnits === 0) {
    console.log('');
    console.log('?? DATABASE BERSIH! Siap pakai dari nol.');
  }

  await p.$disconnect();
})();
