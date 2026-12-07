const express = require('express');
const router = express.Router();
const prisma = require('../../config/prisma');
const { generateIcal } = require('./ical.generator');

// GET /ical/:token.ics � PUBLIK (tanpa auth, karena OTA yang akses)
router.get('/:file', async (req, res, next) => {
  try {
    const file = req.params.file;
    if (!file.endsWith('.ics')) {
      return res.status(404).type('text/plain').send('Not found');
    }
    const token = file.slice(0, -4);

    const ota = await prisma.otaSource.findUnique({
      where: { exportToken: token },
      include: { unit: true },
    });

    if (!ota || !ota.unit || ota.unit.status === 'deleted') {
      return res.status(404).type('text/plain').send('Calendar not found');
    }

    const bookings = await prisma.booking.findMany({
      where: {
        unitId: ota.unitId,
        status: { not: 'cancelled' },
      },
      orderBy: { checkIn: 'asc' },
    });

    const blocks = await prisma.blockedDate.findMany({
      where: { unitId: ota.unitId },
      orderBy: { startDate: 'asc' },
    });

    const ics = generateIcal(ota.unit, bookings, blocks);

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="unit-' + ota.unitId + '.ics"');
    res.send(ics);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
