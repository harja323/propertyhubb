require('dotenv').config();

const app = require('./app');
const logger = require('./utils/logger');
const { startCron } = require('./jobs/sync-ical.job');

const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0'; // Ini kunci agar bisa diakses dari HP

app.listen(PORT, HOST, function () {
  console.log('');
  console.log('===========================================');
  console.log('  PropertyHub Backend');
  console.log('  Environment : ' + process.env.NODE_ENV);
  console.log('  Port        : ' + PORT);
  console.log('  Localhost   : http://localhost:' + PORT);
  console.log('  Network     : http://192.168.55.130:' + PORT); // IP Laptop Anda
  console.log('===========================================');
  console.log('');

  // Start cron setelah server siap
  startCron();
});
