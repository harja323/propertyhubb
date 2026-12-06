const express = require('express');
const router = express.Router();
const { syncOtaSource } = require('./ical.sync');
const { success } = require('../../utils/response');
const authenticate = require('../../middlewares/auth.middleware');
const requireRole = require('../../middlewares/role.middleware');

router.use(authenticate);
router.use(requireRole('admin'));

router.post('/ota/:otaSourceId', async function (req, res, next) {
  try {
    const result = await syncOtaSource(Number(req.params.otaSourceId));
    return success(res, result, 'Sync selesai');
  } catch (err) {
    next(err);
  }
});

router.post('/all', async function (req, res, next) {
  try {
    const prisma = require('../../config/prisma');
    const sources = await prisma.otaSource.findMany({
      where: { connectionType: 'ical', importEnabled: true, importUrl: { not: null } },
    });
    const results = [];
    for (const ota of sources) {
      try {
        const r = await syncOtaSource(ota.id);
        results.push({ otaId: ota.id, platform: ota.platform, result: r });
      } catch (err) {
        results.push({ otaId: ota.id, platform: ota.platform, error: err.message });
      }
    }
    return success(res, results, 'Sync semua selesai');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
