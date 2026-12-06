const service = require('./property.service');
const { success } = require('../../utils/response');

async function create(req, res, next) {
  try {
    const body = req.body;
    if (req.user && req.user.role !== 'admin') {
      body.userId = req.user.id;
    }
    const data = await service.create(body);
    return success(res, data, 'Properti dibuat', 201);
  } catch (err) { next(err); }
}

async function list(req, res, next) {
  try {
    // --- CEK REQ.USER DI TERMINAL ---
    console.log("\n=== CEK ISI REQ.USER ===");
    console.log(req.user); 
    console.log("=========================\n");

    const data = await service.list(req.user);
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
    return success(res, data, 'Properti diperbarui');
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    await service.remove(Number(req.params.id), req.user);
    return success(res, null, 'Properti dihapus');
  } catch (err) { next(err); }
}

module.exports = { create, list, getById, update, remove };