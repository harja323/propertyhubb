
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const prisma = require('../../config/prisma');
const { sendOtpEmail } = require('../../utils/mailer');

// Pengaturan keamanan login
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;

// ==========================================
// LOGIN
// ==========================================

async function login(email, password) {
  if (!email || !password) {
    const e = new Error('Email dan password wajib diisi');
    e.statusCode = 400;
    throw e;
  }

  const user = await prisma.user.findUnique({
    where: { email }
  });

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

  const now = new Date();

  // Periksa apakah akun sedang terkunci
  if (user.lockedUntil && user.lockedUntil > now) {
    const remainingMs = user.lockedUntil.getTime() - now.getTime();
    const remainingMinutes = Math.ceil(remainingMs / 60000);

    const e = new Error(
      `Akun terkunci karena terlalu banyak percobaan login. Coba lagi dalam ${remainingMinutes} menit.`
    );
    e.statusCode = 423;
    throw e;
  }

  // Jika masa penguncian sudah berakhir, reset penghitung
  if (user.lockedUntil && user.lockedUntil <= now) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null
      }
    });
  }

  // Periksa password
  const passwordCorrect = await bcrypt.compare(
    password,
    user.passwordHash
  );

  // Jika password salah
  if (!passwordCorrect) {
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: {
          increment: 1
        }
      }
    });

    // Jika sudah salah 5 kali, kunci akun 15 menit
    if (updatedUser.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
      const lockedUntil = new Date(
        Date.now() + LOCK_DURATION_MINUTES * 60 * 1000
      );

      await prisma.user.update({
        where: { id: user.id },
        data: {
          lockedUntil
        }
      });

      const e = new Error(
        'Akun terkunci selama 15 menit karena 5 kali salah memasukkan password.'
      );
      e.statusCode = 423;
      throw e;
    }

    const remainingAttempts =
      MAX_LOGIN_ATTEMPTS - updatedUser.failedLoginAttempts;

    const e = new Error(
      `Email atau password salah. Sisa percobaan: ${remainingAttempts} kali.`
    );
    e.statusCode = 401;
    throw e;
  }

  // Jika password benar, reset penghitung kesalahan
  // dan catat waktu login
  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: new Date()
    }
  });

  // Buat token login
  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '8h'
    }
  );

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      mustChangePassword: user.mustChangePassword
    }
  };
}

// ==========================================
// REQUEST PASSWORD RESET / KIRIM OTP
// ==========================================

async function requestPasswordReset(email) {
  const user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user) {
    const e = new Error('Email tidak terdaftar');
    e.statusCode = 404;
    throw e;
  }

  // Generate OTP 6 digit
  const otp = crypto.randomInt(100000, 1000000).toString();

  const expiry = new Date();
  expiry.setMinutes(expiry.getMinutes() + 15);

  // Simpan OTP ke database
  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetToken: otp,
      resetTokenExpiry: expiry
    }
  });

  // Kirim OTP melalui email
  await sendOtpEmail(user.email, otp);

  return {
    message: 'OTP berhasil dikirim ke email'
  };
}

// ==========================================
// RESET PASSWORD
// ==========================================

async function resetPassword(email, otp, newPassword) {
  if (!email || !otp || !newPassword) {
    const e = new Error('Data tidak lengkap');
    e.statusCode = 400;
    throw e;
  }

  const user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user || user.resetToken !== String(otp)) {
    const e = new Error('Kode OTP salah atau tidak valid');
    e.statusCode = 400;
    throw e;
  }

  if (
    !user.resetTokenExpiry ||
    new Date() > user.resetTokenExpiry
  ) {
    const e = new Error(
      'Kode OTP sudah kedaluwarsa, silakan minta lagi'
    );
    e.statusCode = 400;
    throw e;
  }

  // Hash password baru
  const hash = await bcrypt.hash(newPassword, 10);

  // Simpan password baru dan buka kunci akun
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: hash,
      resetToken: null,
      resetTokenExpiry: null,
      mustChangePassword: false,

      // Reset keamanan login
      failedLoginAttempts: 0,
      lockedUntil: null
    }
  });

  return {
    message: 'Password berhasil direset'
  };
}

// ==========================================
// EXPORT
// ==========================================

module.exports = {
  login,
  requestPasswordReset,
  resetPassword
};
