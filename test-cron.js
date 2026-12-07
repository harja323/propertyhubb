require('dotenv').config();
const { runSyncBatch } = require('./src/jobs/sync-ical.job');

runSyncBatch()
  .then(function () {
    console.log('Manual run selesai.');
    process.exit(0);
  })
  .catch(function (err) {
    console.error('Error:', err);
    process.exit(1);
  });
