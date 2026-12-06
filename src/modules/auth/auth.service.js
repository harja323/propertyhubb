const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../../config/prisma');

async function login(email, password) {
  if (!email || !password) {
    const e = new Error('Email dan password wajib diisi');
    e.statusCode = 400;
    throw e;
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    const e = new Error('Email atau password salah');
    e.statusCode = 401;
    throw e;
  }

  if (user.status !== 'active') {
    const e = new Error('Akun tidak aktif');
    e.statusCode = 403;
    throw e;
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    const e = new Error('Email atau password salah');
    e.statusCode = 401;
    throw e;
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    },
  };
}

module.exports = { login };
