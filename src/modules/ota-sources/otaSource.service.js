const crypto = require('crypto');
const prisma = require('../../config/prisma');

const VALID_PLATFORMS = ['airbnb', 'booking', 'agoda', 'trip'];

async function create(unitId, data) {
  if (!data.platform || !VALID_PLATFORMS.includes(data.platform)) {
    const e = new Error('Platform harus salah satu: ' + VALID_PLATFORMS.join(', '));
    e.statusCode = 400;
    throw e;
  }

  const unit = await prisma.unit.findUnique({ where: { id: unitId } });
  if (!unit || unit.status === 'deleted') {
    const e = new Error('Unit tidak ditemukan');
    e.statusCode = 404;
    throw e;
  }

  if (data.platform === 'agoda' && unit.roomCount !== 1) {
    const e = new Error('Agoda hanya mendukung unit dengan roomCount = 1');
    e.statusCode = 400;
    throw e;
  }

  if (!data.importUrl) {
    const e = new Error('importUrl wajib diisi');
    e.statusCode = 400;
    throw e;
  }

  if (!/^https?:\/\//i.test(data.importUrl)) {
    const e = new Error('importUrl harus berupa URL http/https');
    e.statusCode = 400;
    throw e;
  }

  const dupUrl = await prisma.otaSource.findFirst({
    where: { importUrl: data.importUrl },
  });
  if (dupUrl) {
    const e = new Error('URL iCal sudah dipakai di unit lain');
    e.statusCode = 409;
    throw e;
  }

  const dupPlatform = await prisma.otaSource.findFirst({
    where: { unitId, platform: data.platform },
  });
  if (dupPlatform) {
    const e = new Error('Platform ' + data.platform + ' sudah ada di unit ini');
    e.statusCode = 409;
    throw e;
  }

  const created = await prisma.otaSource.create({
    data: {
      unitId,
      platform: data.platform,
      connectionType: 'ical',
      importUrl: data.importUrl,
      importEnabled: true,
      exportToken: crypto.randomBytes(16).toString('hex'),
      lastSyncStatus: 'never',
    },
  });

  // AUTO-SYNC: Langsung sync setelah dibuat
  let syncResult = null;
  try {
    const { syncOtaSource } = require('../ical/ical.sync');
    syncResult = await syncOtaSource(created.id);
    console.log('[ota] auto-sync ' + data.platform + ' OK:', syncResult);
  } catch (err) {
    console.error('[ota] auto-sync failed:', err.message);
  }

  return { ota: created, syncResult };
}

async function list(unitId) {
  return prisma.otaSource.findMany({
    where: { unitId },
    orderBy: { platform: 'asc' },
  });
}

async function getById(id) {
  const ota = await prisma.otaSource.findUnique({ where: { id } });
  if (!ota) {
    const e = new Error('OTA source tidak ditemukan');
    e.statusCode = 404;
    throw e;
  }
  return ota;
}

async function update(id, data) {
  const existing = await getById(id);
  const patch = {};
  if (data.importUrl !== undefined) patch.importUrl = data.importUrl;
  if (data.importEnabled !== undefined) patch.importEnabled = !!data.importEnabled;

  const updated = await prisma.otaSource.update({ where: { id }, data: patch });

  // AUTO-SYNC jika importUrl berubah
  let syncResult = null;
  if (data.importUrl && data.importUrl !== existing.importUrl) {
    try {
      const { syncOtaSource } = require('../ical/ical.sync');
      syncResult = await syncOtaSource(id);
      console.log('[ota] auto-sync after update ' + updated.platform + ' OK:', syncResult);
    } catch (err) {
      console.error('[ota] auto-sync after update failed:', err.message);
    }
  }

  return { ota: updated, syncResult };
}

async function remove(id) {
  await getById(id);
  return prisma.otaSource.delete({ where: { id } });
}

async function regenerateToken(id) {
  await getById(id);
  return prisma.otaSource.update({
    where: { id },
    data: { exportToken: crypto.randomBytes(16).toString('hex') },
  });
}

module.exports = { create, list, getById, update, remove, regenerateToken };