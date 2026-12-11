const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit'); // <-- TAMBAHAN BARU
const controller = require('./auth.controller');
const authenticate = require('../../middlewares/auth.middleware');

// ==========================================
// SATPAM LOGIN (RATE LIMITING)
// ==========================================
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 5, // Maksimal 5 request per IP
  message: { 
    success: false, 
    message: 'Terlalu banyak percobaan login. Silakan coba lagi setelah 15 menit.' 
  },
  standardHeaders: true, 
  legacyHeaders: false, 
});
// ==========================================

// Pasang loginLimiter HANYA di route login
router.post('/login', loginLimiter, controller.login);

// Route lain biarkan seperti biasa
router.post('/forgot-password', controller.forgotPassword);
router.post('/reset-password', controller.resetPassword);
router.post('/change-password', authenticate, controller.changePassword);
router.post('/change-email', authenticate, controller.changeEmail);

module.exports = router;