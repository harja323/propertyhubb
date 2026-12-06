const service = require('./booking.service');
const { success } = require('../../utils/response');

async function create(req, res, next) {
  try {
    const data = await service.create(req.body, req.user);
    return success(res, data, 'Booking dibuat', 201);
  } catch (err) { next(err); }
}

async function list(req, res, next) {
  try {
    const data = await service.list(req.query, req.user);
    return success(res, data, 'OK');
  } catch (err) { next(err); }
}

async function getById(req, res, next) {
  try {
    const data = await service.getById(Number(req.params.id), req.user);
    return success(res, data, 'OK');
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const data = await service.update(Number(req.params.id), req.body, req.user);
    return success(res, data, 'Booking diperbarui');
  } catch (err) { next(err); }
}

async function checkIn(req, res, next) {
  try {
    const data = await service.checkIn(Number(req.params.id), req.body, req.user);
    return success(res, data, 'Check-in berhasil');
  } catch (err) { next(err); }
}

async function checkOut(req, res, next) {
  try {
    const data = await service.checkOut(Number(req.params.id), req.user);
    return success(res, data, 'Check-out berhasil');
  } catch (err) { next(err); }
}

async function cancel(req, res, next) {
  try {
    const data = await service.cancel(Number(req.params.id), req.body.reason, req.user);
    return success(res, data, 'Booking dibatalkan');
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    await service.remove(Number(req.params.id), req.user);
    return success(res, null, 'Booking dihapus');
  } catch (err) { next(err); }
}

module.exports = { create, list, getById, update, checkIn, checkOut, cancel, remove };