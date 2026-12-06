require('dotenv').config();
const { parseIcs } = require('./src/modules/ical/ical.parser');

const url = process.argv[2];

(async () => {
  if (!url) { console.error('Usage: node test-fetch-parse.js <URL>'); process.exit(1); }

  console.log('Fetching: ' + url);
  const res = await fetch(url);
  console.log('Status: ' + res.status);

  if (!res.ok) {
    console.error('GAGAL fetch: HTTP ' + res.status);
    process.exit(1);
  }

  const text = await res.text();
  console.log('Isi: ' + text.length + ' karakter');
  console.log('');
  console.log('--- 20 baris pertama ---');
  text.split(/\r?\n/).slice(0, 20).forEach(l => console.log(l));
  console.log('');
  console.log('--- Hasil Parse ---');

  try {
    const events = parseIcs(text);
    console.log('Event ditemukan: ' + events.length);
    events.forEach((e, i) => {
      console.log('  ' + (i+1) + '. UID=' + e.uid);
      console.log('     ' + e.start.toISOString().slice(0,10) + ' ? ' + e.end.toISOString().slice(0,10));
      console.log('     Summary: ' + (e.summary || '-'));
    });
  } catch (err) {
    console.error('PARSE ERROR: ' + err.message);
  }
})();
