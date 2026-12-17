
const prisma = require('../../config/prisma');
const { parseIcs } = require('./ical.parser');

// Mencegah sync OTA yang sama berjalan bersamaan
const activeSyncs = new Set();

async function fetchIcs(url) {
  const controller = new AbortController();
  const timeout = setTimeout(function () { controller.abort(); }, 15000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.text();
  } finally {
    clearTimeout(timeout);
  }
}

// Mesin sync utama - logika lama dipertahankan
async function runSyncOtaSource(otaSourceId) {
  const ota = await prisma.otaSource.findUnique({ where: { id: otaSourceId } });
  if (!ota) throw new Error('OTA tidak ditemukan');
  
  if (ota.connectionType !== 'ical') return { skipped: true, reason: 'Bukan iCal' };
  if (!ota.importUrl) return { skipped: true, reason: 'URL Import kosong di database' };
  if (!ota.importEnabled) return { skipped: true, reason: 'Sync DIMATIKAN' };

  try {
    const content = await fetchIcs(ota.importUrl);
    const events = parseIcs(content);
    
    let inserted = 0, updated = 0, skipped = 0, cancelled = 0;
    const processedUids = new Set();
    
    for (const ev of events) {
      processedUids.add(ev.uid);
      
      // 1. Cek apakah ada booking LAIN di database yang bentrok tanggalnya
      const overlapping = await prisma.booking.findFirst({
        where: {
          unitId: ota.unitId,
          status: 'booked',
          externalUid: { not: ev.uid },
          AND: [
            { checkIn: { lt: ev.end } },
            { checkOut: { gt: ev.start } }
          ]
        }
      });

      if (overlapping) {
         const existingDuration = overlapping.checkOut.getTime() - overlapping.checkIn.getTime();
         const newDuration = ev.end.getTime() - ev.start.getTime();
         
         if (newDuration >= existingDuration) {
             // Jika data baru lebih panjang/sama, batalkan data lama
             await prisma.booking.update({ 
                where: { id: overlapping.id }, 
                data: { status: 'cancelled', notes: '[Auto-Cancel] Overlapped by new sync' } 
             });
             cancelled++;
             console.log(`[sync] Batalin ID ${overlapping.id} karena kalah panjang dari ${ev.uid}`);
         } else {
             // Jika data baru lebih pendek, abaikan data baru
             console.log(`[sync] Skip ${ev.uid} karena tumpang tindih dan lebih pendek dari ID ${overlapping.id}`);
             continue; 
         }
      }
      
      // 2. Cek apakah data ini udah pernah masuk
      const existing = await prisma.booking.findFirst({
        where: { unitId: ota.unitId, externalUid: ev.uid },
      });
      
      if (existing) {
        if (existing.status === 'cancelled') {
          await prisma.booking.update({
            where: { id: existing.id },
            data: { 
              status: 'booked',
              checkIn: ev.start, 
              checkOut: ev.end,
              notes: (existing.notes ? existing.notes + ' | ' : '') + '[Restored] Reappeared in iCal'
            },
          });
          updated++;
        } else if (existing.checkIn.getTime() !== ev.start.getTime() || existing.checkOut.getTime() !== ev.end.getTime()) {
          await prisma.booking.update({
            where: { id: existing.id },
            data: { checkIn: ev.start, checkOut: ev.end },
          });
          updated++;
        } else {
          skipped++;
        }
        continue;
      }
      
      // 3. Fallback match (tanpa UID)
      const fallback = await prisma.booking.findFirst({
        where: { 
          unitId: ota.unitId, 
          source: ota.platform, 
          checkIn: ev.start, 
          checkOut: ev.end,
          status: 'booked'
        },
      });
      
      if (fallback) {
        await prisma.booking.update({
          where: { id: fallback.id },
          data: { externalUid: ev.uid },
        });
        updated++;
      } else {
        // 4. Insert data baru
        await prisma.booking.create({
          data: { 
            unitId: ota.unitId, 
            source: ota.platform, 
            externalUid: ev.uid, 
            checkIn: ev.start, 
            checkOut: ev.end, 
            status: 'booked' 
          },
        });
        inserted++;
      }
    }
    
    // 5. Deteksi cancel (jika data hilang dari iCal)
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    
    const activeBookings = await prisma.booking.findMany({
      where: {
        unitId: ota.unitId,
        source: ota.platform,
        status: 'booked',
        checkIn: { gte: today },
        externalUid: { not: null }
      }
    });
    
    for (const b of activeBookings) {
      if (!processedUids.has(b.externalUid)) {
        const cancelNote = '[Auto-cancel] Missing from iCal at ' + new Date().toISOString();
        await prisma.booking.update({
          where: { id: b.id },
          data: {
            status: 'cancelled',
            notes: (b.notes ? b.notes + ' | ' : '') + cancelNote
          }
        });
        cancelled++;
        console.log('[sync] AUTO-CANCEL HILANG: booking #' + b.id + ' (UID=' + b.externalUid + ')');
      }
    }

    // =======================================================
    // 6. FITUR SAPU BERSIH (AUTO-CLEANUP DATABASE)
    // Menyapu semua sisa data dobel jika ada yang lolos
    // =======================================================
    const allBooked = await prisma.booking.findMany({
      where: { unitId: ota.unitId, source: ota.platform, status: 'booked' }
    });
    
    // Urutkan dari durasi paling panjang
    allBooked.sort((a, b) => (b.checkOut.getTime() - b.checkIn.getTime()) - (a.checkOut.getTime() - a.checkIn.getTime()));
    
    const keptBookings = [];
    for (const b of allBooked) {
      let isOverlap = false;
      for (const kept of keptBookings) {
        if (b.checkIn < kept.checkOut && b.checkOut > kept.checkIn) {
          isOverlap = true;
          break;
        }
      }
      
      if (isOverlap) {
        await prisma.booking.update({
          where: { id: b.id },
          data: { status: 'cancelled', notes: '[Auto-Cleanup] Overlapped by longer booking' }
        });
        cancelled++;
        console.log(`[sync-cleanup] Membatalkan ID ${b.id} karena tumpang tindih.`);
      } else {
        keptBookings.push(b);
      }
    }
    // =======================================================
    
    const message = 'Sync OK (' + inserted + ' baru, ' + updated + ' update, ' + skipped + ' skip, ' + cancelled + ' dibatalkan)';
    
    await prisma.otaSource.update({
      where: { id: otaSourceId },
      data: {
        lastSyncedAt: new Date(),
        lastSyncStatus: 'ok',
        lastSyncMessage: message,
        syncFailCount: 0,
      },
    });
    
    return { ok: true, total: events.length, inserted, updated, skipped, cancelled };
    
  } catch (err) {
    await prisma.otaSource.update({
      where: { id: otaSourceId },
      data: {
        lastSyncedAt: new Date(),
        lastSyncStatus: 'failed',
        lastSyncMessage: err.message,
        syncFailCount: { increment: 1 },
      },
    });
    throw new Error('Sync gagal: ' + err.message);
  }
}

// Pengunci untuk semua pemanggil: Owner, Admin, cron, dan auto-sync
async function syncOtaSource(otaSourceId) {
  const id = Number(otaSourceId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('ID OTA tidak valid');
  }

  if (activeSyncs.has(id)) {
    return {
      ok: true,
      skipped: true,
      reason: 'Sync OTA ini sedang berjalan',
    };
  }

  activeSyncs.add(id);

  try {
    return await runSyncOtaSource(id);
  } finally {
    activeSyncs.delete(id);
  }
}

module.exports = { syncOtaSource };
