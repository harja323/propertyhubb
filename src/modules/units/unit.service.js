
const prisma = require('../../config/prisma');

async function create(propertyId, data) {
  if (!data.name) {
    const e = new Error('Nama unit wajib diisi');
    e.statusCode = 400;
    throw e;
  }

  const property = await prisma.property.findUnique({
    where: { id: propertyId }
  });

  if (!property || property.status === 'deleted') {
    const e = new Error('Properti tidak ditemukan');
    e.statusCode = 404;
    throw e;
  }

  const existing = await prisma.unit.findFirst({
    where: { propertyId, name: data.name }
  });

  if (existing) {
    const e = new Error('Nama unit sudah dipakai di properti ini');
    e.statusCode = 409;
    throw e;
  }

  return prisma.unit.create({
    data: {
      propertyId,
      name: data.name,
      type: data.type || 'Standard',
      capacity: Number(data.capacity) || 2,
      roomCount: Number(data.roomCount) || 1,
      basePrice: Number(data.basePrice) || 0,
      floor: data.floor || null,
      status: data.status || 'active',
    },
  });
}

async function list(propertyId, user) {
  const where = {
    status: { not: 'deleted' },
    property: {
      is: {
        status: { not: 'deleted' }
      }
    }
  };

  if (propertyId) {
    where.propertyId = propertyId;
  }

  if (user && user.role !== 'admin') {
    where.property.is.userId = user.id;
  }

  return prisma.unit.findMany({
    where,
    include: { otaSources: true },
    orderBy: [{ propertyId: 'asc' }, { name: 'asc' }],
  });
}

async function getById(id, user) {
  const unit = await prisma.unit.findUnique({
    where: { id },
    include: {
      property: true,
      otaSources: true
    },
  });

  if (!unit || unit.status === 'deleted' ||
      unit.property.status === 'deleted') {
    const e = new Error('Unit tidak ditemukan');
    e.statusCode = 404;
    throw e;
  }

  if (user && user.role !== 'admin' &&
      unit.property.userId !== user.id) {
    const e = new Error('Anda tidak memiliki akses ke unit ini');
    e.statusCode = 403;
    throw e;
  }

  return unit;
}

async function update(id, data, user) {
  await getById(id, user);

  return prisma.unit.update({
    where: { id },
    data: {
      name: data.name,
      type: data.type,
      capacity: data.capacity !== undefined ? Number(data.capacity) : undefined,
      roomCount: data.roomCount !== undefined ? Number(data.roomCount) : undefined,
      basePrice: data.basePrice !== undefined ? Number(data.basePrice) : undefined,
      floor: data.floor,
      status: data.status,
    },
  });
}

async function remove(id, user) {
  await getById(id, user);

  return prisma.unit.delete({
    where: { id },
  });
}

module.exports = { create, list, getById, update, remove };
