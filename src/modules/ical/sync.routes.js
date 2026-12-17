
const express = require('express');
const router = express.Router();
const { syncOtaSource } = require('./ical.sync');
const { success } = require('../../utils/response');
const authenticate = require('../../middlewares/auth.middleware');
const requireRole = require('../../middlewares/role.middleware');
const prisma = require('../../config/prisma');

router.use(authenticate);

// ==========================================
// ADMIN SYNC - LOGIKA LAMA DIPERTAHANKAN
// ==========================================
router.post('/ota/:otaSourceId', requireRole('admin'), async function (req, res, next) {
  try {
    const result = await syncOtaSource(Number(req.params.otaSourceId));
    return success(res, result, 'Sync selesai');
  } catch (err) {
    next(err);
  }
});

router.post('/all', requireRole('admin'), async function (req, res, next) {
  try {
    const sources = await prisma.otaSource.findMany({
      where: {
        connectionType: 'ical',
        importEnabled: true,
        importUrl: { not: null },
      },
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

// ==========================================
// OWNER SYNC - KHUSUS UNIT MILIK OWNER LOGIN
// ==========================================
router.post('/owner/all', requireRole('owner'), async function (req, res, next) {
  try {
    const sources = await prisma.otaSource.findMany({
      where: {
        connectionType: 'ical',
        importEnabled: true,
        importUrl: { not: null },
        unit: {
          is: {
            status: { not: 'deleted' },
            property: {
              is: {
                userId: req.user.id,
                status: { not: 'deleted' },
              },
            },
          },
        },
      },
      include: {
        unit: {
          include: {
            property: true,
          },
        },
      },
    });

    const results = [];

    for (const ota of sources) {
      try {
        const result = await syncOtaSource(ota.id);
        results.push({
          otaId: ota.id,
          unitId: ota.unitId,
          unitName: ota.unit.name,
          propertyName: ota.unit.property.name,
          platform: ota.platform,
          result,
        });
      } catch (err) {
        results.push({
          otaId: ota.id,
          unitId: ota.unitId,
          unitName: ota.unit.name,
          platform: ota.platform,
          error: err.message,
        });
      }
    }

    return success(res, results, 'Sync semua OTA Owner selesai');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
