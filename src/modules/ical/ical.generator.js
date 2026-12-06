// iCal Generator - manual, tanpa library eksternal
// Format: date-only (VALUE=DATE) untuk avoid timezone bug

function pad(n) {
  return String(n).padStart(2, '0');
}

function toIcsDate(date) {
  const d = new Date(date);
  const y = d.getUTCFullYear();
  const m = pad(d.getUTCMonth() + 1);
  const day = pad(d.getUTCDate());
  return '' + y + m + day;
}

function nowIcsStamp() {
  const d = new Date();
  return (
    d.getUTCFullYear() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    'T' +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    'Z'
  );
}

function escapeIcs(str) {
  if (str == null) return '';
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function generateIcal(unit, bookings, blocks) {
  const lines = [];
  const stamp = nowIcsStamp();

  lines.push('BEGIN:VCALENDAR');
  lines.push('VERSION:2.0');
  lines.push('PRODID:-//PropertyHub//Calendar//EN');
  lines.push('CALSCALE:GREGORIAN');
  lines.push('METHOD:PUBLISH');
  lines.push('X-WR-CALNAME:' + escapeIcs('Unit ' + unit.name));
  lines.push('X-WR-TIMEZONE:Asia/Jakarta');

  for (const b of bookings) {
    lines.push('BEGIN:VEVENT');
    lines.push('UID:booking-' + b.id + '@propertyhub.local');
    lines.push('DTSTAMP:' + stamp);
    lines.push('DTSTART;VALUE=DATE:' + toIcsDate(b.checkIn));
    lines.push('DTEND;VALUE=DATE:' + toIcsDate(b.checkOut));
    lines.push('SUMMARY:' + escapeIcs('Reserved'));
    lines.push('STATUS:CONFIRMED');
    lines.push('END:VEVENT');
  }

  for (const bl of blocks) {
    lines.push('BEGIN:VEVENT');
    lines.push('UID:block-' + bl.id + '@propertyhub.local');
    lines.push('DTSTAMP:' + stamp);
    lines.push('DTSTART;VALUE=DATE:' + toIcsDate(bl.startDate));
    lines.push('DTEND;VALUE=DATE:' + toIcsDate(bl.endDate));
    lines.push('SUMMARY:' + escapeIcs(bl.reason || 'Blocked'));
    lines.push('STATUS:CONFIRMED');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

module.exports = { generateIcal };
