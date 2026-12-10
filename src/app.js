require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==============================================================
// 1. OTOMATIS REDIRECT .html KE URL BERSIH (TANPA .html)
// ==============================================================
app.use((req, res, next) => {
  if (req.path.endsWith('.html')) {
    const cleanPath = req.path.slice(0, -5); // Hapus 5 huruf (.html)
    return res.redirect(301, cleanPath);
  }
  next();
});

// ==============================================================
// 2. PERBAIKAN: Paksa header UTF-8 & Clean URL (extensions: ['html'])
// ==============================================================
app.use(express.static(path.join(__dirname, '../public'), {
  extensions: ['html'], // <--- INI KUNCI BIAR URL TANPA .HTML JALAN
  setHeaders: function (res, filePath) {
    if (filePath.endsWith('.html')) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
    } else if (filePath.endsWith('.js')) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    } else if (filePath.endsWith('.css')) {
      res.setHeader('Content-Type', 'text/css; charset=utf-8');
    }
  }
}));
// ==============================================================

app.get('/api/health', function (req, res) {
  res.json({ success: true, message: 'Server berjalan', timestamp: new Date().toISOString(), env: process.env.NODE_ENV });
});

app.use('/api/auth', require('./modules/auth/auth.routes'));
app.use('/api/properties', require('./modules/properties/property.routes'));
app.use('/api/units', require('./modules/units/unit.routes'));
app.use('/api/sync', require('./modules/ical/sync.routes'));
app.use('/api/bookings', require('./modules/bookings/booking.routes'));
app.use('/api/blocks', require('./modules/bookings/block.routes'));
app.use('/api/calendar', require('./modules/calendar/calendar.routes'));
app.use('/api/dashboard', require('./modules/dashboard/dashboard.routes'));
app.use('/api/users', require('./modules/users/user.routes')); // <-- Route Baru

app.use('/ical', require('./modules/ical/ical.routes'));

app.use(function (req, res) {
  res.status(404).json({ success: false, message: 'Route ' + req.method + ' ' + req.path + ' tidak ditemukan' });
});

app.use(require('./middlewares/error.middleware'));

module.exports = app;