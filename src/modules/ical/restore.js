const fs = require('fs');
const path = require('path');

// 1. KODE ASLI CALENDAR CONTROLLER
const calendarController = `const prisma = require('../../config/prisma');
const { success } = require('../../utils/response');
const OTA_COLORS = { airbnb: { bg: '#FF5A5F', label: 'Airbnb' }, booking: { bg: '#003580', label: 'Booking.com' }, agoda: { bg: '#5B2C87', label: 'Agoda' }, trip: { bg: '#287DFA', label: 'Trip.com' }, manual: { bg: '#9CA3AF', label: 'Manual' } };
function toIsoDate(d) { const dt = d instanceof Date ? d : new Date(d); return dt.toISOString().slice(0, 10); }
async function getCalendar(req, res, next) {
  try {
    const { unitId, propertyId, from, to } = req.query;
    const whereBooking = { status: { not: 'cancelled' } }; const whereBlock = {};
    if (unitId) { whereBooking.unitId = Number(unitId); whereBlock.unitId = Number(unitId); } else if (propertyId) {
      const units = await prisma.unit.findMany({ where: { propertyId: Number(propertyId), status: { not: 'deleted' } }, select: { id: true } });
      const ids = units.map(u => u.id); whereBooking.unitId = { in: ids }; whereBlock.unitId = { in: ids };
    }
    if (from || to) {
      whereBooking.AND = []; if (from) whereBooking.AND.push({ checkOut: { gte: new Date(from) } }); if (to) whereBooking.AND.push({ checkIn: { lte: new Date(to) } });
      whereBlock.AND = []; if (from) whereBlock.AND.push({ endDate: { gte: new Date(from) } }); if (to) whereBlock.AND.push({ startDate: { lte: new Date(to) } });
    }
    const [bookings, blocks] = await Promise.all([ prisma.booking.findMany({ where: whereBooking, include: { unit: { select: { id: true, name: true } } } }), prisma.blockedDate.findMany({ where: whereBlock }) ]);
    const events = [];
    for (const b of bookings) {
      const color = OTA_COLORS[b.source] || OTA_COLORS.manual;
      events.push({ id: 'booking-' + b.id, title: color.label + (b.guestName ? ' - ' + b.guestName : ''), start: toIsoDate(b.checkIn), end: toIsoDate(b.checkOut), backgroundColor: color.bg, borderColor: color.bg, extendedProps: { type: 'booking', bookingId: b.id, source: b.source, status: b.status, unitId: b.unitId, unitName: b.unit ? b.unit.name : null, guestName: b.guestName, totalPrice: b.totalPrice } });
    }
    for (const bl of blocks) {
      events.push({ id: 'block-' + bl.id, title: bl.reason || 'Blocked', start: toIsoDate(bl.startDate), end: toIsoDate(bl.endDate), backgroundColor: '#374151', borderColor: '#374151', extendedProps: { type: 'block', blockId: bl.id, unitId: bl.unitId, reason: bl.reason } });
    }
    return success(res, { events, total: events.length }, 'OK');
  } catch (err) { next(err); }
}
module.exports = { getCalendar };`;

// 2. KODE ASLI DASHBOARD CONTROLLER
const dashboardController = `const prisma = require("../../config/prisma");
const { success } = require("../../utils/response");
function isoDate(d) { return d.toISOString().slice(0, 10); }
async function getStats(req, res, next) {
  try {
    const { propertyId } = req.query; const now = new Date();
    const todayStr = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    const monthStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1)); const monthEnd = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 1));
    const thirtyDaysAgo = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - 30)); const sixtyDaysAhead = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + 60));
    const whereBase = { status: { not: "cancelled" }, checkOut: { gte: thirtyDaysAgo }, checkIn: { lte: sixtyDaysAhead } };
    if (propertyId) { whereBase.unit = { propertyId: Number(propertyId) }; }
    const bookings = await prisma.booking.findMany({ where: whereBase, select: { id: true, source: true, checkIn: true, checkOut: true, totalPrice: true, status: true } });
    const todayCheckin = bookings.filter(function (b) { return isoDate(b.checkIn) === todayStr; }).length;
    const todayCheckout = bookings.filter(function (b) { return isoDate(b.checkOut) === todayStr; }).length;
    const inHouse = bookings.filter(function (b) { return isoDate(b.checkIn) < todayStr && isoDate(b.checkOut) > todayStr; }).length;
    const monthBookings = bookings.filter(function (b) { return b.checkIn >= monthStart && b.checkIn < monthEnd; }); const bySource = {};
    monthBookings.forEach(function (b) { bySource[b.source] = (bySource[b.source] || 0) + 1; });
    const trend30 = [];
    for (let i = 0; i < 30; i++) { const day = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + i)); const dayStr = isoDate(day); const count = bookings.filter(function (b) { const ci = new Date(b.checkIn); const co = new Date(b.checkOut); return ci <= day && co > day; }).length; trend30.push({ date: dayStr, count: count }); }
    return success(res, { todayCheckin, todayCheckout, inHouse, totalBookings: monthBookings.length, bySource, trend30 }, "OK");
  } catch (err) { next(err); }
}
async function getCustomReport(req, res, next) {
  try {
    const { startDate, endDate, unitId, ota } = req.query;
    if (!startDate || !endDate) { const e = new Error('Tanggal mulai dan akhir wajib diisi'); e.statusCode = 400; throw e; }
    const start = new Date(startDate); const end = new Date(endDate); end.setDate(end.getDate() + 1);
    const whereClause = { status: { not: "cancelled" }, checkOut: { gte: start, lt: end } };
    if (unitId) { whereClause.unitId = Number(unitId); } if (ota) { whereClause.source = ota; }
    const bookings = await prisma.booking.findMany({ where: whereClause, select: { checkIn: true, checkOut: true } });
    let totalNights = 0; bookings.forEach(function(b) { const ci = new Date(b.checkIn); const co = new Date(b.checkOut); const diff = Math.round((co - ci) / (1000 * 60 * 60 * 24)); totalNights += diff > 0 ? diff : 0; });
    return success(res, { total: bookings.length, totalNights: totalNights }, "OK");
  } catch (err) { next(err); }
}
module.exports = { getStats, getCustomReport };`;

// 3. KODE ASLI ICAL PARSER
const icalParser = `const ical = require('node-ical');
function toDateOnly(input) {
  if (!input) return null; const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}
function parseIcs(content) {
  const parseFn = (ical.sync && ical.sync.parseICS) ? ical.sync.parseICS : ical.parseICS;
  if (typeof parseFn !== 'function') { throw new Error('node-ical API tidak dikenali'); }
  const data = parseFn(content); const events = [];
  for (const key of Object.keys(data)) {
    const item = data[key]; if (!item || item.type !== 'VEVENT') continue;
    const start = toDateOnly(item.start); const end = toDateOnly(item.end); if (!start || !end) continue;
    events.push({ uid: item.uid || key, start: start, end: end, summary: item.summary || '' });
  }
  return events;
}
module.exports = { parseIcs };`;

// FUNGSI EKSEKUSI PENULISAN FILE
function tulis(filePath, content) {
  fs.writeFileSync(path.join(__dirname, filePath), content);
  console.log(`âœ… Berhasil me-reset: ${filePath}`);
}

console.log("=== MULAI RESET SEMUA FILE KE ASLINYA ===");
tulis('backend/src/modules/calendar/calendar.controller.js', calendarController);
tulis('backend/src/modules/dashboard/dashboard.controller.js', dashboardController);
tulis('backend/src/modules/ical/ical.parser.js', icalParser);

console.log("=== SELESAI ===");
console.log("Silakan cek file lo, semuanya udah balik ke awal.");