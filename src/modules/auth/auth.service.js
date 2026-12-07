const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../../config/prisma');
const { sendOtpEmail } = require('../../utils/mailer'); // Import fungsi email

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

// FUNGSI BARU: Kirim OTP ke Email
async function requestPasswordReset(email) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    const e = new Error('Email tidak terdaftar'); e.statusCode = 404; throw e;
  }

  // Generate 6 digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiry = new Date();
  expiry.setMinutes(expiry.getMinutes() + 15); // Berlaku 15 menit

  // Simpan OTP ke database
  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetToken: otp,
      resetTokenExpiry: expiry
    }
  });

  // Kirim via Email
  await sendOtpEmail(user.email, otp);
  
  return { message: 'OTP berhasil dikirim ke email' };
}

// FUNGSI BARU: Verifikasi OTP dan Simpan Password Baru
async function resetPassword(email, otp, newPassword) {
  if (!email || !otp || !newPassword) {
    const e = new Error('Data tidak lengkap'); e.statusCode = 400; throw e;
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.resetToken !== otp) {
    const e = new Error('Kode OTP salah atau tidak valid'); e.statusCode = 400; throw e;
  }

  if (new Date() > user.resetTokenExpiry) {
    const e = new Error('Kode OTP sudah kedaluwarsa, silakan minta lagi'); e.statusCode = 400; throw e;
  }

  const hash = await bcrypt.hash(newPassword, 10);
  
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: hash,
      resetToken: null,
      resetTokenExpiry: null,
      mustChangePassword: false
    }
  });

  return { message: 'Password berhasil direset' };
}

module.exports = { login, requestPasswordReset, resetPassword };