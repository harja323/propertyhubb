const prisma = require('../../config/prisma');

function validateDates(checkIn, checkOut) {
  const ci = new Date(checkIn);
  const co = new Date(checkOut);
  if (isNaN(ci.getTime()) || isNaN(co.getTime())) {
    const e = new Error('Tanggal checkIn/checkOut tidak valid');
    e.statusCode = 400;
    throw e;
  }
  if (co <= ci) {
    const e = new Error('checkOut harus setelah checkIn');
    e.statusCode = 400;
    throw e;
  }
  return { checkIn: ci, checkOut: co };
}

async function checkOverlap(unitId, checkIn, checkOut, excludeId) {
  const where = {
    unitId,
    status: { notIn: ['cancelled', 'checked_out'] },
    AND: [
      { checkIn: { lt: checkOut } },
      { checkOut: { gt: checkIn } },
    ],
  };
  if (excludeId) where.id = { not: excludeId };
  return prisma.booking.findFirst({ where });
}

async function create(data, user) {
  if (!data.unitId) {
    const e = new Error('unitId wajib');
    e.statusCode = 400;
    throw e;
  }
  const dates = validateDates(data.checkIn, data.checkOut);
  
  // Pastikan unitnya ada dan milik user (jika staff)
  const unit = await prisma.unit.findUnique({ 
    where: { id: Number(data.unitId) },
    include: { property: true }
  });
  
  if (!unit || unit.status === 'deleted') {
    const e = new Error('Unit tidak ditemukan');
    e.statusCode = 404;
    throw e;
  }
  
  if (user && user.role !== 'admin' && unit.property.userId !== user.id) {
    const e = new Error('Anda tidak punya akses ke unit ini');
    e.statusCode = 403;
    throw e;
  }

  const conflict = await checkOverlap(Number(data.unitId), dates.checkIn, dates.checkOut);
  if (conflict) {
    const e = new Error('Tanggal bentrok dengan booking lain (' + conflict.checkIn.toISOString().slice(0, 10) + ' s/d ' + conflict.checkOut.toISOString().slice(0, 10) + ')');
    e.statusCode = 409;
    throw e;
  }

  return prisma.booking.create({
    data: {
      unitId: Number(data.unitId),
      source: data.source || 'manual',
      guestName: data.guestName || null,
      guestPhone: data.guestPhone || null,
      guestEmail: data.guestEmail || null,
      guestIdNumber: data.guestIdNumber || null,
      checkIn: dates.checkIn,
      checkOut: dates.checkOut,
      totalPrice: data.totalPrice != null ? Number(data.totalPrice) : null,
      notes: data.notes || null,
      status: 'booked',
    },
  });
}

async function list(filters, user) {
  // PERBAIKAN: Default-nya langsung sembunyikan data 'cancelled' di level database
  const where = { status: { not: 'cancelled' } };
  
  // Kalau frontend minta spesifik status tertentu, baru timpa
  if (filters.status) where.status = filters.status; 
  
  if (filters.unitId) where.unitId = Number(filters.unitId);
  if (filters.source) where.source = filters.source;
  
  if (filters.from || filters.to) {
    where.AND = [];
    if (filters.from) where.AND.push({ checkOut: { gte: new Date(filters.from) } });
    if (filters.to) where.AND.push({ checkIn: { lte: new Date(filters.to) } });
  }

  // SATPAM DATA: Staff cuma bisa liat bookingan dari properti miliknya
  if (user && user.role !== 'admin') {
    where.unit = { property: { userId: user.id } };
  }

  return prisma.booking.findMany({
    where,
    include: { unit: { select: { id: true, name: true, propertyId: true } } },
    orderBy: { checkIn: 'desc' },
    // PERBAIKAN: Naikkan batas maksimal jadi 5000 agar data lama tidak terpotong
    take: filters.limit ? Number(filters.limit) : 5000,
  });
}

async function getById(id, user) {
  const b = await prisma.booking.findUnique({
    where: { id },
    include: { unit: { include: { property: true } } },
  });
  
  if (!b) {
    const e = new Error('Booking tidak ditemukan');
    e.statusCode = 404;
    throw e;
  }

  if (user && user.role !== 'admin' && b.unit.property.userId !== user.id) {
    const e = new Error('Anda tidak memiliki akses ke booking ini');
    e.statusCode = 403;
    throw e;
  }

  return b;
}

async function update(id, data, user) {
  const b = await getById(id, user);
  const patch = {};
  if (data.guestName !== undefined) patch.guestName = data.guestName;
  if (data.guestPhone !== undefined) patch.guestPhone = data.guestPhone;
  if (data.guestEmail !== undefined) patch.guestEmail = data.guestEmail;
  if (data.guestIdNumber !== undefined) patch.guestIdNumber = data.guestIdNumber;
  if (data.totalPrice !== undefined) patch.totalPrice = data.totalPrice == null ? null : Number(data.totalPrice);
  if (data.notes !== undefined) patch.notes = data.notes;

  if (data.checkIn || data.checkOut) {
    const ci = data.checkIn ? new Date(data.checkIn) : b.checkIn;
    const co = data.checkOut ? new Date(data.checkOut) : b.checkOut;
    const dates = validateDates(ci, co);
    const conflict = await checkOverlap(b.unitId, dates.checkIn, dates.checkOut, id);
    if (conflict) {
      const e = new Error('Tanggal baru bentrok dengan booking lain');
      e.statusCode = 409;
      throw e;
    }
    patch.checkIn = dates.checkIn;
    patch.checkOut = dates.checkOut;
  }

  return prisma.booking.update({ where: { id }, data: patch });
}

async function checkIn(id, guestData, user) {
  const b = await getById(id, user);
  if (b.status !== 'booked') {
    const e = new Error('Booking tidak dalam status "booked" (status: ' + b.status + ')');
    e.statusCode = 400;
    throw e;
  }
  const patch = {
    status: 'checked_in',
    checkedInAt: new Date(),
  };
  if (guestData && guestData.guestName) patch.guestName = guestData.guestName;
  if (guestData && guestData.guestIdNumber) patch.guestIdNumber = guestData.guestIdNumber;
  if (guestData && guestData.guestPhone) patch.guestPhone = guestData.guestPhone;
  return prisma.booking.update({ where: { id }, data: patch });
}

async function checkOut(id, user) {
  const b = await getById(id, user);
  if (b.status !== 'checked_in') {
    const e = new Error('Booking belum check-in (status: ' + b.status + ')');
    e.statusCode = 400;
    throw e;
  }
  return prisma.booking.update({
    where: { id },
    data: { status: 'checked_out', checkedOutAt: new Date() },
  });
}

async function cancel(id, reason, user) {
  const b = await getById(id, user);
  if (b.status === 'checked_out') {
    const e = new Error('Booking sudah check-out, tidak bisa dibatalkan');
    e.statusCode = 400;
    throw e;
  }
  return prisma.booking.update({
    where: { id },
    data: {
      status: 'cancelled',
      notes: (b.notes ? b.notes + ' | ' : '') + 'Cancelled: ' + (reason || 'no reason'),
    },
  });
}

async function remove(id, user) {
  await getById(id, user);
  return prisma.booking.update({
    where: { id },
    data: { status: 'cancelled' },
  });
}

module.exports = { create, list, getById, update, checkIn, checkOut, cancel, remove };