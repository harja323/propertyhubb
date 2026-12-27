const prisma = require('../../config/prisma');

async function create(data) {
  if (!data.name) {
    const e = new Error('Nama properti wajib diisi'); e.statusCode = 400; throw e;
  }

  let unitsData = [];
  if (data.units && Array.isArray(data.units)) {
    unitsData = data.units
      .map(function (u) {
        const name = (u.name || '').trim();
        const type = (u.type || '').trim() || 'Standard';
        const roomRaw = Number(u.roomCount);
        const roomCount = (Number.isInteger(roomRaw) && roomRaw >= 1) ? roomRaw : 1;
        return { name, type, roomCount };
      })
      .filter(function (u) { return u.name !== ''; });
  }

  return prisma.property.create({
    data: {
      name: data.name,
      address: data.address || null,
      ownerName: data.ownerName || null,
      email: data.email || null,
      phone: data.phone || null,
      timezone: data.timezone || 'Asia/Jakarta',
      status: data.status || 'active',
      userId: data.userId || null,
      units: { create: unitsData }
    },
    include: { units: true },
  });
}

async function list(user) {
  // Satpam Data: Kalau bukan admin, cuma boleh liat punya sendiri
  const whereClause = { status: { not: 'deleted' } };

  if (user && user.role !== 'admin') {
    whereClause.userId = user.id;
  }

  return prisma.property.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
    include: { units: { where: { status: { not: 'deleted' } } } }
  });
}

async function getById(id, user) {
  const property = await prisma.property.findUnique({
    where: { id },
    include: { units: { where: { status: { not: 'deleted' } } } }
  });

  if (!property || property.status === 'deleted') {
    const e = new Error('Properti tidak ditemukan'); e.statusCode = 404; throw e;
  }

  // Satpam Data: Cek kepemilikan
  if (user && user.role !== 'admin' && property.userId !== user.id) {
    const e = new Error('Anda tidak memiliki akses ke properti ini'); e.statusCode = 403; throw e;
  }

  return property;
}

async function update(id, data, user) {
  // Cek akses dulu (lempar error kalau bukan admin dan bukan pemilik)
  await getById(id, user);

  const patch = {};
  if (data.name !== undefined) patch.name = data.name;
  if (data.address !== undefined) patch.address = data.address;
  if (data.ownerName !== undefined) patch.ownerName = data.ownerName;
  if (data.email !== undefined) patch.email = data.email;
  if (data.phone !== undefined) patch.phone = data.phone;
  if (data.timezone !== undefined) patch.timezone = data.timezone;
  if (data.status !== undefined) patch.status = data.status;
  // Hanya Admin yang boleh mindahin kepemilikan properti
  if (data.userId !== undefined && user.role === 'admin') patch.userId = data.userId;

  // Bungkus seluruh perubahan dalam transaksi:
  // kalau satu gagal, semua di-rollback biar data nggak setengah-setengah
  return prisma.$transaction(async (tx) => {
    // 1) Update data properti
    await tx.property.update({
      where: { id: Number(id) },
      data: patch,
    });

    // 2) Sinkronisasi daftar unit (kalau payload bawa units)
    if (data.units && Array.isArray(data.units)) {
      const existingUnits = await tx.unit.findMany({
        where: { propertyId: Number(id), status: { not: 'deleted' } }
      });
      const incomingIds = data.units
        .filter(u => u.id)
        .map(u => Number(u.id));

      // 2a) Unit yang dihapus di form (ada di DB, nggak ada di payload)
      for (const ex of existingUnits) {
        if (!incomingIds.includes(ex.id)) {
          // Cek apakah unit punya booking (termasuk checked_out / cancelled)
          // Kalau ada → soft delete (biar booking history tetap valid)
          const hasAnyBooking = await tx.booking.findFirst({
            where: { unitId: ex.id }
          });

          if (hasAnyBooking) {
            // Soft delete + rename supaya nggak bentrok @@unique([propertyId, name])
            const suffix = '__deleted_' + Date.now() + '_' + ex.id;
            await tx.unit.update({
              where: { id: ex.id },
              data: {
                status: 'deleted',
                name: ex.name + suffix
              }
            });
          } else {
            // Aman: hard delete (nggak ada booking, nggak ada FK yang bakal cascade)
            await tx.unit.delete({ where: { id: ex.id } });
          }
        }
      }

      // ==========================================================
      // 2a.5) VALIDASI ANTI-IDOR (fail-fast)
      // Semua u.id di payload HARUS benar-benar milik properti ini.
      // Kalau nggak, throw → transaksi rollback, unit properti lain aman.
      // ==========================================================
      const validUnitIds = new Set(existingUnits.map(u => u.id));

      for (const u of data.units) {
        if (u.id) {
          const uid = Number(u.id);
          if (!validUnitIds.has(uid)) {
            const e = new Error('Unit #' + uid + ' tidak ditemukan di properti ini');
            e.statusCode = 404;
            throw e;
          }
        } else {
          const newName = (u.name || '').trim();
          if (!newName) {
            const e = new Error('Nama unit wajib diisi');
            e.statusCode = 400;
            throw e;
          }
        }
      }

      // 2b) Update / create unit dari payload (termasuk type + roomCount)
      for (const u of data.units) {
        const name = (u.name || '').trim();

        const typeRaw = u.type !== undefined ? String(u.type).trim() : '';
        const roomRaw = u.roomCount !== undefined ? Number(u.roomCount) : NaN;
        const hasValidRoom = Number.isInteger(roomRaw) && roomRaw >= 1;

        if (u.id) {
          // Update: cuma update field yang memang dikirim (biar kalau payload
          // nggak bawa type/roomCount, data lama nggak ke-reset ke default)
          const patchUnit = { name };
          if (typeRaw !== '') patchUnit.type = typeRaw;
          if (hasValidRoom) patchUnit.roomCount = roomRaw;

          await tx.unit.update({
            where: { id: Number(u.id) },
            data: patchUnit
          });
        } else {
          await tx.unit.create({
            data: {
              name,
              propertyId: Number(id),
              type: typeRaw || 'Standard',
              roomCount: hasValidRoom ? roomRaw : 1
            }
          });
        }
      }
    }

    // 3) Return properti + units terkini (yang aktif aja)
    return tx.property.findUnique({
      where: { id: Number(id) },
      include: { units: { where: { status: { not: 'deleted' } } } }
    });
  });
}

async function remove(id, user) {
  await getById(id, user); // Cek akses dulu

  const units = await prisma.unit.findMany({
    where: { propertyId: id },
    select: { id: true }
  });
  const unitIds = units.map(function (u) { return u.id; });

  await prisma.$transaction([
    prisma.booking.deleteMany({ where: { unitId: { in: unitIds } } }),
    prisma.blockedDate.deleteMany({ where: { unitId: { in: unitIds } } }),
    prisma.otaSource.deleteMany({ where: { unitId: { in: unitIds } } }),
    prisma.unit.deleteMany({ where: { propertyId: id } }),
    prisma.property.delete({ where: { id } }),
  ]);
  return { deleted: true, propertyId: id, unitsDeleted: unitIds.length };
}

module.exports = { create, list, getById, update, remove };