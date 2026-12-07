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

// 1. FUNGSI LUPA PASSWORD (Memicu pengiriman OTP via Email)
async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    
    try {
      await authService.requestPasswordReset(email);
    } catch (error) {
      // Demi keamanan, jika email tidak terdaftar, kita tetap bilang "berhasil"
      // agar hacker tidak bisa menebak-nebak email mana yang ada di database.
      if (error.statusCode !== 404) throw error;
    }

    return success(res, null, 'Jika email Anda terdaftar, kode OTP telah dikirim ke email Anda.');
  } catch (err) { next(err); }
}

// 2. FUNGSI RESET PASSWORD (Validasi OTP & Simpan Password Baru)
async function resetPassword(req, res, next) {
  try {
    const { email, otp, newPassword } = req.body;
    
    if (!otp || !newPassword || newPassword.length < 6) {
      const e = new Error('Data tidak valid. Password minimal 6 karakter.'); e.statusCode = 400; throw e;
    }

    await authService.resetPassword(email, otp, newPassword);
    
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