const authService = require('./auth.service');
const bcrypt = require('bcryptjs');
const prisma = require('../../config/prisma');
const { success } = require('../../utils/response');

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    return success(res, result, 'Login berhasil');
  } catch (err) { next(err); }
}

// 1. FUNGSI LUPA PASSWORD (Generate OTP)
async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    
    // Demi keamanan, jika email tidak ada, kita tetap bilang "berhasil" agar tidak ada yang bisa menebak email terdaftar
    if (!user) {
      return success(res, null, 'Jika email terdaftar, kode OTP telah dibuat.');
    }

    // Generate 6 digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 15 * 60 * 1000); // Berlaku 15 menit

    await prisma.user.update({
      where: { email },
      data: { resetToken: otp, resetTokenExpiry: expiry }
    });

    // TAMPILKAN OTP DI TERMINAL (Karena belum pakai Email)
    console.log('\n=============================================');
    console.log(`🔐 KODE OTP UNTUK ${email}`);
    console.log(`👉 KODE : ${otp}`);
    console.log(`⏰ Berlaku 15 menit.`);
    console.log('=============================================\n');

    return success(res, null, 'Kode OTP telah dibuat. Silakan cek terminal server.');
  } catch (err) { next(err); }
}

// 2. FUNGSI RESET PASSWORD (Validasi OTP)
async function resetPassword(req, res, next) {
  try {
    const { email, otp, newPassword } = req.body;
    
    if (!otp || !newPassword || newPassword.length < 6) {
      const e = new Error('Data tidak valid. Password minimal 6 karakter.'); e.statusCode = 400; throw e;
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.resetToken !== otp) {
      const e = new Error('Kode OTP salah atau tidak valid.'); e.statusCode = 400; throw e;
    }

    if (new Date() > new Date(user.resetTokenExpiry)) {
      const e = new Error('Kode OTP sudah kedaluwarsa. Silakan minta kode baru.'); e.statusCode = 400; throw e;
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { email },
      data: { passwordHash: newHash, resetToken: null, resetTokenExpiry: null }
    });

    return success(res, null, 'Password berhasil direset. Silakan login.');
  } catch (err) { next(err); }
}

async function changePassword(req, res, next) {
  try {
    const { oldPassword, newPassword } = req.body;
    const userEmail = req.user.email; 
    if (!oldPassword || !newPassword) { const e = new Error('Wajib diisi'); e.statusCode = 400; throw e; }
    const user = await prisma.user.findUnique({ where: { email: userEmail } });
    const ok = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!ok) { const e = new Error('Password lama salah'); e.statusCode = 401; throw e; }
    const newHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { email: userEmail }, data: { passwordHash: newHash } });
    return success(res, null, 'Password berhasil diubah');
  } catch (err) { next(err); }
}

async function changeEmail(req, res, next) {
  try {
    const { newEmail, password } = req.body;
    const oldEmail = req.user.email;
    const user = await prisma.user.findUnique({ where: { email: oldEmail } });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) { const e = new Error('Password salah'); e.statusCode = 401; throw e; }
    
    await prisma.user.update({ where: { id: user.id }, data: { email: newEmail } });
    const newToken = require('jsonwebtoken').sign({ id: user.id, email: newEmail, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
    return success(res, { token: newToken, email: newEmail }, 'Email berhasil diubah');
  } catch (err) { next(err); }
}

module.exports = { login, forgotPassword, resetPassword, changePassword, changeEmail };