const prisma = require('../../config/prisma');

async function create(data) {
  if (!data.name) {
    const e = new Error('Nama properti wajib diisi'); e.statusCode = 400; throw e;
  }

  let unitsData = [];
  if (data.units && Array.isArray(data.units)) {
    unitsData = data.units.map(function(u) { return { name: u.name }; });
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
      userId: data.userId || null, // <--- Simpan pemiliknya
      units: { create: unitsData }
    },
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
    include: { units: true }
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
  // Panggil getById dengan user biar dicek aksesnya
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

  const updatedProp = await prisma.property.update({
    where: { id: Number(id) },
    data: patch,
  });

  if (data.units && Array.isArray(data.units)) {
    const existingUnits = await prisma.unit.findMany({ where: { propertyId: Number(id) } });
    const incomingIds = data.units.filter(u => u.id).map(u => Number(u.id));

    for (const ex of existingUnits) {
      if (!incomingIds.includes(ex.id)) {
        const hasBooking = await prisma.booking.findFirst({ where: { unitId: ex.id } });
        if (!hasBooking) {
          await prisma.unit.delete({ where: { id: ex.id } });
        }
      }
    }

    for (const u of data.units) {
      if (u.id) {
        await prisma.unit.update({
          where: { id: Number(u.id) },
          data: { name: u.name }
        });
      } else {
        await prisma.unit.create({
          data: { name: u.name, propertyId: Number(id) }
        });
      }
    }
  }

  return updatedProp;
}

async function remove(id, user) {
  await getById(id, user); // Cek akses dulu

  const units = await prisma.unit.findMany({ where: { propertyId: id }, select: { id: true } });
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