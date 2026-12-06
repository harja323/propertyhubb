const cron = require('node-cron');
const prisma = require('../config/prisma');
const { syncOtaSource } = require('../modules/ical/ical.sync');
const logger = require('../utils/logger');

async function runSyncBatch() {
  const startTime = Date.now();
  logger.info('[cron] sync batch dimulai');

  const sources = await prisma.otaSource.findMany({
    where: {
      connectionType: 'ical',
      importEnabled: true,
      importUrl: { not: null },
    },
  });

  if (sources.length === 0) {
    logger.info('[cron] tidak ada OTA source aktif');
    return;
  }

  let total = 0, inserted = 0, updated = 0, skipped = 0, failed = 0;

  for (const ota of sources) {
    try {
      const r = await syncOtaSource(ota.id);
      if (r.skipped) continue;
      total += r.total || 0;
      inserted += r.inserted || 0;
      updated += r.updated || 0;
      skipped += r.skippedCount || 0;
    } catch (err) {
      failed++;
      logger.error('[cron] sync gagal ota=' + ota.id + ' (' + ota.platform + '): ' + err.message);
    }
  }

  const duration = Date.now() - startTime;
  logger.info('[cron] selesai dalam ' + duration + 'ms: ' +
    sources.length + ' source, ' +
    inserted + ' baru, ' +
    updated + ' update, ' +
    failed + ' gagal');
}

function startCron() {
  // Setiap 30 menit
  cron.schedule('*/30 * * * *', function () {
    runSyncBatch().catch(function (err) {
      logger.error('[cron] fatal: ' + err.message);
    });
  });
  logger.info('[cron] terjadwal: setiap 30 menit');
}

module.exports = { startCron, runSyncBatch };
