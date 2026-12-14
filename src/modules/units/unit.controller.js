
const service = require('./unit.service');
const { success } = require('../../utils/response');

async function create(req, res, next) {
  try {
    const propertyId = Number(req.body.propertyId || req.params.propertyId);

    if (!propertyId) {
      const e = new Error('propertyId wajib diisi');
      e.statusCode = 400;
      throw e;
    }

    const data = await service.create(propertyId, req.body);
    return success(res, data, 'Unit dibuat', 201);
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const propertyId = req.query.propertyId
      ? Number(req.query.propertyId)
      : null;

    const data = await service.list(propertyId, req.user);
    return success(res, data, 'OK');
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const data = await service.getById(Number(req.params.id), req.user);
    return success(res, data, 'OK');
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const data = await service.update(
      Number(req.params.id),
      req.body,
      req.user
    );

    return success(res, data, 'Unit diperbarui');
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await service.remove(Number(req.params.id), req.user);
    return success(res, null, 'Unit dihapus');
  } catch (err) {
    next(err);
  }
}

module.exports = { create, list, getById, update, remove };
