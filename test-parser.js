const { parseIcs } = require('./src/modules/ical/ical.parser');

const sampleIcs = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'PRODID:-//Airbnb//Calendar//EN',
  'BEGIN:VEVENT',
  'UID:abc123@airbnb.com',
  'DTSTART;VALUE=DATE:20261025',
  'DTEND;VALUE=DATE:20261028',
  'SUMMARY:Reserved',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:def456@airbnb.com',
  'DTSTART;VALUE=DATE:20261101',
  'DTEND;VALUE=DATE:20261103',
  'SUMMARY:Reserved - John',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

const events = parseIcs(sampleIcs);
console.log('Total event:', events.length);
for (const e of events) {
  console.log(' -', e.uid, '|', e.start.toISOString().slice(0,10), '?', e.end.toISOString().slice(0,10), '|', e.summary);
}
