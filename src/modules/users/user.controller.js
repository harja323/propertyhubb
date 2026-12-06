const service = require('./user.service');
const { success } = require('../../utils/response');

async function create(req, res, next) {
  try { 
    const data = await service.createUser(req.body); 
    return success(res, data, 'User berhasil dibuat', 201); 
  } catch (err) { next(err); }
}

async function list(req, res, next) {
  try { 
    const data = await service.listUsers(); 
    return success(res, data, 'OK'); 
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try { 
    const data = await service.updateUser(Number(req.params.id), req.body); 
    return success(res, data, 'User diperbarui'); 
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try { 
    await service.removeUser(Number(req.params.id), req.user.id); 
    return success(res, null, 'User dihapus'); 
  } catch (err) { next(err); }
}

module.exports = { create, list, update, remove };