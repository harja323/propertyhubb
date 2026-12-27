const prisma = require('../../config/prisma');
const bcrypt = require('bcryptjs');

function normalizePropertyIds(propertyIds) {
  if (!Array.isArray(propertyIds)) return [];

  const ids = [...new Set(propertyIds.map(Number))];

  if (ids.some(id => !Number.isInteger(id) || id <= 0)) {
    const e = new Error('ID properti tidak valid');
    e.statusCode = 400;
    throw e;
  }

  return ids;
}

function isValidEmail(str) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str);
}

async function assignProperties(tx, userId, propertyIds) {
  await tx.property.updateMany({
    where: { userId },
    data: { userId: null }
  });

  if (propertyIds.length > 0) {
    const properties = await tx.property.findMany({
      where: { id: { in: propertyIds } },
      select: { id: true }
    });

    if (properties.length !== propertyIds.length) {
      const e = new Error('Ada properti yang tidak ditemukan');
      e.statusCode = 400;
      throw e;
    }

    await tx.property.updateMany({
      where: { id: { in: propertyIds } },
      data: { userId }
    });
  }
}

async function createUser(data) {
  if (!data.email || !data.fullName || !data.password) {
    const e = new Error('Nama, Email, dan Password wajib diisi');
    e.statusCode = 400;
    throw e;
  }

  const email = String(data.email).trim();

  if (!isValidEmail(email)) {
    const e = new Error('Format email tidak valid');
    e.statusCode = 400;
    throw e;
  }

  const existing = await prisma.user.findUnique({
    where: { email }
  });

  if (existing) {
    const e = new Error('Email sudah terdaftar');
    e.statusCode = 409;
    throw e;
  }

  const role = data.role || 'staff';
  const propertyIds = role === 'owner'
    ? normalizePropertyIds(data.propertyIds)
    : [];

  const passwordHash = await bcrypt.hash(data.password, 10);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        fullName: data.fullName,
        passwordHash,
        role,
        status: 'active',
        mustChangePassword: true
      }
    });

    if (role === 'owner') {
      await assignProperties(tx, user.id, propertyIds);
    }

    return user;
  });
}

async function listUsers() {
  return prisma.user.findMany({
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      status: true,
      createdAt: true,
      properties: {
        select: {
          id: true,
          name: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });
}

async function updateUser(id, data) {
  try {
    return await prisma.$transaction(async (tx) => {
      const currentUser = await tx.user.findUnique({
        where: { id },
        select: { role: true, email: true }
      });

      if (!currentUser) {
        const e = new Error('User tidak ditemukan');
        e.statusCode = 404;
        throw e;
      }

      // Bangun patch — hanya field yang dikirim yang di-update
      const patch = {};

      // --- fullName ---
      if (data.fullName !== undefined) {
        const fullName = String(data.fullName).trim();
        if (!fullName) {
          const e = new Error('Nama lengkap wajib diisi');
          e.statusCode = 400;
          throw e;
        }
        patch.fullName = fullName;
      }

      // --- email (SEKARANG BISA DIEDIT) ---
      if (data.email !== undefined) {
        const email = String(data.email).trim();

        if (!email) {
          const e = new Error('Email wajib diisi');
          e.statusCode = 400;
          throw e;
        }

        if (!isValidEmail(email)) {
          const e = new Error('Format email tidak valid');
          e.statusCode = 400;
          throw e;
        }

        // Cek duplikat HANYA kalau email berubah
        if (email !== currentUser.email) {
          const existing = await tx.user.findUnique({
            where: { email },
            select: { id: true }
          });

          if (existing && Number(existing.id) !== Number(id)) {
            const e = new Error('Email sudah dipakai user lain');
            e.statusCode = 409;
            throw e;
          }
        }

        patch.email = email;
      }

      // --- role & status ---
      if (data.role !== undefined) patch.role = data.role;
      if (data.status !== undefined) patch.status = data.status;

      const newRole = data.role || currentUser.role;

      const user = await tx.user.update({
        where: { id },
        data: patch
      });

      // Sync properties
      if (newRole !== 'owner') {
        await assignProperties(tx, id, []);
      } else if (data.propertyIds !== undefined) {
        await assignProperties(
          tx,
          id,
          normalizePropertyIds(data.propertyIds)
        );
      }

      return user;
    });
  } catch (err) {
    // Safety net: kalau race condition bikin Prisma lempar unique constraint
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target)
        ? err.meta.target.join(',')
        : String(err.meta?.target || '');

      if (target.includes('email')) {
        const e = new Error('Email sudah dipakai user lain');
        e.statusCode = 409;
        throw e;
      }
    }
    throw err;
  }
}

async function removeUser(id, currentUserId) {
  if (Number(id) === Number(currentUserId)) {
    const e = new Error('Anda tidak bisa menghapus akun Anda sendiri');
    e.statusCode = 400;
    throw e;
  }

  return prisma.user.delete({
    where: { id }
  });
}

module.exports = {
  createUser,
  listUsers,
  updateUser,
  removeUser
};