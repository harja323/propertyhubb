const express = require('express');
const router = express.Router();
const controller = require('./unit.controller');
const otaRoutes = require('../ota-sources/otaSource.routes');
const authenticate = require('../../middlewares/auth.middleware');
const requireRole = require('../../middlewares/role.middleware');

router.use(authenticate);

router.get('/', controller.list);
router.get('/:id', controller.getById);
router.post('/', requireRole('admin'), controller.create);
router.patch('/:id', requireRole('admin'), controller.update);
router.delete('/:id', requireRole('admin'), controller.remove);

router.use('/:unitId/ota-sources', otaRoutes);

module.exports = router;
