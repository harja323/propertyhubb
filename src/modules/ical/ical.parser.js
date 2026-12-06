const ical = require('node-ical');

function toDateOnly(input) {
  if (!input) return null;
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return null;

  // Paksa ambil format tanggal berdasarkan Waktu Indonesia (WIB)
  // Locale 'en-CA' otomatis menghasilkan format YYYY-MM-DD
  const dateStr = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  
  // Kembalikan sebagai objek Date murni jam 00:00 UTC (biar database seneng)
  return new Date(dateStr + 'T00:00:00.000Z');
}

function parseIcs(content) {
  const parseFn = (ical.sync && ical.sync.parseICS) ? ical.sync.parseICS : ical.parseICS;
  if (typeof parseFn !== 'function') {
    throw new Error('node-ical API tidak dikenali');
  }
  const data = parseFn(content);
  const events = [];
  for (const key of Object.keys(data)) {
    const item = data[key];
    if (!item || item.type !== 'VEVENT') continue;
    const start = toDateOnly(item.start);
    const end = toDateOnly(item.end);
    if (!start || !end) continue;
    events.push({
      uid: item.uid || key,
      start: start,
      end: end,
      summary: item.summary || '',
    });
  }
  return events;
}

module.exports = { parseIcs };