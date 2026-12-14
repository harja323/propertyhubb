const prisma = require('../../config/prisma');
const { success } = require('../../utils/response');

const OTA_COLORS = {
  airbnb:  { bg: '#FF5A5F', label: 'Airbnb' },
  booking: { bg: '#003580', label: 'Booking.com' },
  agoda:   { bg: '#5B2C87', label: 'Agoda' },
  trip:    { bg: '#287DFA', label: 'Trip.com' },
  manual:  { bg: '#9CA3AF', label: 'Manual' },
};

function toIsoDate(d) {
  if (!d) return null;
  const dt = d instanceof Date ? d : new Date(d);
  // Paksa tambah 7 jam (WIB) biar tanggal gak mundur
  const wibTime = new Date(dt.getTime() + (7 * 60 * 60 * 1000));
  return wibTime.toISOString().slice(0, 10);
}

async function getCalendar(req, res, next) {
  try {
    const { unitId, propertyId, from, to } = req.query;

    const whereBooking = { status: { not: 'cancelled' } };
    const whereBlock = {};

    // ==========================================
    // SATPAM ANTI-BOCOR: Cek Hak Akses
    // ==========================================
    let allowedUnitIds = null;

    if (req.user && req.user.role !== 'admin') {
      // Cari semua unit yang propertinya milik si Owner ini
      const userUnits = await prisma.unit.findMany({
        where: { 
          property: { userId: req.user.id },
          status: { not: 'deleted' }
        },
        select: { id: true }
      });
      allowedUnitIds = userUnits.map(u => u.id);

      // Kalau Owner ini nggak punya unit sama sekali, langsung return kosong!
      if (allowedUnitIds.length === 0) {
        return success(res, { events: [], total: 0 }, 'OK');
      }
    }

    // Kalau ada filter Unit spesifik
    if (unitId) {
      const parsedUnitId = Number(unitId);
      // Pastikan unit yang diminta beneran milik dia (kalau dia bukan admin)
      if (allowedUnitIds && !allowedUnitIds.includes(parsedUnitId)) {
        return success(res, { events: [], total: 0 }, 'OK');
      }
      whereBooking.unitId = parsedUnitId;
      whereBlock.unitId = parsedUnitId;
    } 
    // Kalau filter Properti spesifik
    else if (propertyId) {
      const units = await prisma.unit.findMany({
        where: { 
          propertyId: Number(propertyId), 
          status: { not: 'deleted' },
          // Pastikan properti ini milik dia (kalau dia bukan admin)
          ...(allowedUnitIds ? { id: { in: allowedUnitIds } } : {})
        },
        select: { id: true },
      });
      const ids = units.map(u => u.id);
      
      if (ids.length === 0) {
         return success(res, { events: [], total: 0 }, 'OK');
      }
      whereBooking.unitId = { in: ids };
      whereBlock.unitId = { in: ids };
    } 
    // Kalau nggak milih apa-apa (Semua Properti)
    else {
      if (allowedUnitIds) {
        // Paksa filter cuma unit miliknya
        whereBooking.unitId = { in: allowedUnitIds };
        whereBlock.unitId = { in: allowedUnitIds };
      }
    }

    if (from || to) {
      whereBooking.AND = [];
      if (from) whereBooking.AND.push({ checkOut: { gte: new Date(from) } });
      if (to) whereBooking.AND.push({ checkIn: { lte: new Date(to) } });

      whereBlock.AND = [];
      if (from) whereBlock.AND.push({ endDate: { gte: new Date(from) } });
      if (to) whereBlock.AND.push({ startDate: { lte: new Date(to) } });
    }

    const [bookings, blocks] = await Promise.all([
      prisma.booking.findMany({
        where: whereBooking,
        include: { unit: { select: { id: true, name: true } } },
      }),
      prisma.blockedDate.findMany({ where: whereBlock }),
    ]);

    const events = [];

    for (const b of bookings) {
      const color = OTA_COLORS[b.source] || OTA_COLORS.manual;
      events.push({
        id: 'booking-' + b.id,
        title: color.label + (b.guestName ? ' - ' + b.guestName : ''),
        start: toIsoDate(b.checkIn),
        end: toIsoDate(b.checkOut),
        backgroundColor: color.bg,
        borderColor: color.bg,
        extendedProps: {
          type: 'booking',
          bookingId: b.id,
          source: b.source,
          status: b.status,
          unitId: b.unitId,
          unitName: b.unit ? b.unit.name : null,
          guestName: b.guestName,
          totalPrice: b.totalPrice,
        },
      });
    }

    for (const bl of blocks) {
      events.push({
        id: 'block-' + bl.id,
        title: bl.reason || 'Blocked',
        start: toIsoDate(bl.startDate),
        end: toIsoDate(bl.endDate),
        backgroundColor: '#374151',
        borderColor: '#374151',
        extendedProps: {
          type: 'block',
          blockId: bl.id,
          unitId: bl.unitId,
          reason: bl.reason,
        },
      });
    }

    return success(res, { events, total: events.length }, 'OK');
  } catch (err) {
    next(err);
  }
}

module.exports = { getCalendar };