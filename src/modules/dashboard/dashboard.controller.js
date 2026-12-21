const prisma = require("../../config/prisma");
const { success } = require("../../utils/response");

// FUNGSI BARU: Paksa pakai WIB (+7 jam) agar tanggal tidak mundur 1 hari
function isoDate(d) { 
  if (!d) return null;
  const dt = d instanceof Date ? d : new Date(d);
  const wibTime = new Date(dt.getTime() + (7 * 60 * 60 * 1000));
  return wibTime.toISOString().slice(0, 10); 
}

async function getStats(req, res, next) {
  try {
    const { propertyId } = req.query;
    const now = new Date();
    
    // OTOMATIS PAKAI WIB
    const todayStr = isoDate(now); 
    
    const monthStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
    const monthEnd = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 1));
    const thirtyDaysAgo = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - 30));
    const sixtyDaysAhead = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + 60));

    const whereBase = {
      status: { not: "cancelled" },
      checkOut: { gte: thirtyDaysAgo },
      checkIn: { lte: sixtyDaysAhead },
    };

    // SATPAM DASHBOARD
    if (propertyId) {
      whereBase.unit = { 
        propertyId: Number(propertyId),
        // Jika bukan admin, pastikan properti itu miliknya
        ...(req.user.role !== 'admin' ? { property: { userId: req.user.id } } : {})
      };
    } else if (req.user.role !== 'admin') {
      // Jika tidak milih properti tapi dia staff, tampilkan semua dari properti miliknya
      whereBase.unit = { property: { userId: req.user.id } };
    }

    const bookings = await prisma.booking.findMany({
      where: whereBase,
      select: { id: true, source: true, checkIn: true, checkOut: true, totalPrice: true, status: true },
    });

    const todayCheckin = bookings.filter(function (b) { return isoDate(b.checkIn) === todayStr; }).length;
    const todayCheckout = bookings.filter(function (b) { return isoDate(b.checkOut) === todayStr; }).length;
    
    const inHouse = bookings.filter(function (b) { 
      return isoDate(b.checkIn) < todayStr && isoDate(b.checkOut) > todayStr; 
    }).length;

    const monthBookings = bookings.filter(function (b) { return b.checkIn >= monthStart && b.checkIn < monthEnd; });
    const bySource = {};
    monthBookings.forEach(function (b) { bySource[b.source] = (bySource[b.source] || 0) + 1; });

    const trend30 = [];
    for (let i = 0; i < 30; i++) {
      const day = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + i));
      const dayStr = isoDate(day);
      const count = bookings.filter(function (b) {
        const ci = new Date(b.checkIn);
        const co = new Date(b.checkOut);
        return ci <= day && co > day;
      }).length;
      trend30.push({ date: dayStr, count: count });
    }

    return success(res, { todayCheckin, todayCheckout, inHouse, totalBookings: monthBookings.length, bySource, trend30 }, "OK");
  } catch (err) { next(err); }
}

async function getCustomReport(req, res, next) {
  try {
    const { startDate, endDate, unitId, propertyId, ota } = req.query;

    if (!startDate || !endDate) {
      const e = new Error('Tanggal mulai dan akhir wajib diisi');
      e.statusCode = 400;
      throw e;
    }
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setDate(end.getDate() + 1); 

    const whereClause = {
      status: { not: "cancelled" },
      checkOut: { gte: start, lt: end }
    };

    // Filter unit / properti
    // Prioritas: unit spesifik > properti (kalau keduanya dikirim, unit menang)
    if (unitId) {
      whereClause.unitId = Number(unitId);
    } else if (propertyId) {
      whereClause.unit = { propertyId: Number(propertyId) };
    }

    if (ota) {
      whereClause.source = ota;
    }

    // SATPAM LAPORAN
    // Kalau non-admin, pastiin cuma bisa liat properti miliknya
    if (req.user.role !== 'admin') {
      whereClause.unit = {
        ...(whereClause.unit || {}),
        property: { userId: req.user.id }
      };
    }

    const bookings = await prisma.booking.findMany({
      where: whereClause,
      select: { checkIn: true, checkOut: true }
    });

    let totalNights = 0;
    bookings.forEach(function(b) {
      const ci = new Date(b.checkIn);
      const co = new Date(b.checkOut);
      const diff = Math.round((co - ci) / (1000 * 60 * 60 * 24));
      totalNights += diff > 0 ? diff : 0;
    });

    return success(res, { total: bookings.length, totalNights: totalNights }, "OK");
  } catch (err) { next(err); }
}

module.exports = { getStats, getCustomReport };