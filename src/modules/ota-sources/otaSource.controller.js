
const service = require('./otaSource.service');
const { success } = require('../../utils/response');

async function create(req, res, next) {
  try {
    const unitId = Number(req.params.unitId);

    if (!unitId) {
      const e = new Error('unitId wajib diisi');
      e.statusCode = 400;
      throw e;
    }

    const result = await service.create(unitId, req.body, req.user);

    const msg =
      result.syncResult && result.syncResult.inserted !== undefined
        ? 'URL disimpan. Sync: ' +
          result.syncResult.total +
          ' event, ' +
          result.syncResult.inserted +
          ' booking baru'
        : 'URL disimpan. Sync sedang berjalan...';

    return success(res, result, msg, 201);
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const data = await service.list(
      Number(req.params.unitId),
      req.user
    );

    return success(res, data, 'OK');
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const result = await service.update(
      Number(req.params.id),
      req.body,
      req.user
    );

    const msg =
      result.syncResult && result.syncResult.inserted !== undefined
        ? 'URL diupdate. Sync: ' +
          result.syncResult.total +
          ' event, ' +
          result.syncResult.inserted +
          ' booking baru'
        : 'URL diupdate';

    return success(res, result, msg);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await service.remove(
      Number(req.params.id),
      req.user
    );

    return success(res, null, 'OTA source dihapus');
  } catch (err) {
    next(err);
  }
}

async function regenerateToken(req, res, next) {
  try {
    const data = await service.regenerateToken(
      Number(req.params.id),
      req.user
    );

    return success(res, data, 'Token diperbarui');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  create,
  list,
  update,
  remove,
  regenerateToken
};
