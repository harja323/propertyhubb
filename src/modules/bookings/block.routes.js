const express = require('express');
const router = express.Router();
const service = require('./block.service');
const { success } = require('../../utils/response');
const authenticate = require('../../middlewares/auth.middleware');
const requireRole = require('../../middlewares/role.middleware');

router.use(authenticate);

router.get('/', async function (req, res, next) {
  try {
    const data = await service.listBlocks(req.query);
    return success(res, data, 'OK');
  } catch (err) { next(err); }
});

router.post('/', requireRole('admin'), async function (req, res, next) {
  try {
    const data = await service.createBlock(req.body);
    return success(res, data, 'Block dibuat', 201);
  } catch (err) { next(err); }
});

router.delete('/:id', requireRole('admin'), async function (req, res, next) {
  try {
    await service.removeBlock(Number(req.params.id));
    return success(res, null, 'Block dihapus');
  } catch (err) { next(err); }
});

module.exports = router;
