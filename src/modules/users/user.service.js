const prisma = require('../../config/prisma');
const bcrypt = require('bcryptjs');

async function createUser(data) {
  if (!data.email || !data.fullName || !data.password) {
    const e = new Error('Nama, Email, dan Password wajib diisi'); e.statusCode = 400; throw e;
  }
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) { const e = new Error('Email sudah terdaftar'); e.statusCode = 409; throw e; }

  const passwordHash = await bcrypt.hash(data.password, 10);
  return prisma.user.create({
    data: {
      email: data.email,
      fullName: data.fullName,
      passwordHash: passwordHash,
      role: data.role || 'staff',
      status: 'active',
      mustChangePassword: true
    }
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
      properties: { select: { id: true, name: true } } // <--- AMBIL DATA PROPERTI
    },
    orderBy: { createdAt: 'desc' }
  });
}

async function updateUser(id, data) {
  // 1. Update data dasar user
  const user = await prisma.user.update({
    where: { id },
    data: { 
      fullName: data.fullName, 
      role: data.role, 
      status: data.status 
    }
  });

  // 2. Update Assign Properti (Hanya jika propertyIds dikirim)
  if (data.propertyIds && Array.isArray(data.propertyIds)) {
    const propIds = data.propertyIds.map(Number);

    // Hapus akses dari properti yang tidak dicentang lagi
    await prisma.property.updateMany({
      where: { 
        userId: id, 
        id: { notIn: propIds } 
      },
      data: { userId: null }
    });

    // Berikan akses ke properti yang dicentang
    if (propIds.length > 0) {
      await prisma.property.updateMany({
        where: { id: { in: propIds } },
        data: { userId: id }
      });
    }
  }

  return user;
}

async function removeUser(id, currentUserId) {
  if (id === currentUserId) {
    const e = new Error('Anda tidak bisa menghapus akun Anda sendiri'); e.statusCode = 400; throw e;
  }
  return prisma.user.delete({ where: { id } });
}

module.exports = { createUser, listUsers, updateUser, removeUser };