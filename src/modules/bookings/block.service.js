const prisma = require('../../config/prisma');

async function createBlock(data) {
  if (!data.unitId) {
    const e = new Error('unitId wajib');
    e.statusCode = 400;
    throw e;
  }
  const start = new Date(data.startDate);
  const end = new Date(data.endDate);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    const e = new Error('Tanggal tidak valid');
    e.statusCode = 400;
    throw e;
  }
  if (end <= start) {
    const e = new Error('endDate harus setelah startDate');
    e.statusCode = 400;
    throw e;
  }

  const conflict = await prisma.booking.findFirst({
    where: {
      unitId: Number(data.unitId),
      status: { notIn: ['cancelled', 'checked_out'] },
      AND: [{ checkIn: { lt: end } }, { checkOut: { gt: start } }],
    },
  });
  if (conflict) {
    const e = new Error('Tidak bisa block: ada booking aktif di tanggal tersebut');
    e.statusCode = 409;
    throw e;
  }

  return prisma.blockedDate.create({
    data: {
      unitId: Number(data.unitId),
      startDate: start,
      endDate: end,
      reason: data.reason || null,
    },
  });
}

async function listBlocks(filters) {
  const where = {};
  if (filters.unitId) where.unitId = Number(filters.unitId);
  return prisma.blockedDate.findMany({
    where,
    orderBy: { startDate: 'asc' },
  });
}

async function removeBlock(id) {
  const b = await prisma.blockedDate.findUnique({ where: { id } });
  if (!b) {
    const e = new Error('Block tidak ditemukan');
    e.statusCode = 404;
    throw e;
  }
  return prisma.blockedDate.delete({ where: { id } });
}

module.exports = { createBlock, listBlocks, removeBlock };
