const express = require('express');
const router = express.Router({ mergeParams: true });
const controller = require('./otaSource.controller');
const requireRole = require('../../middlewares/role.middleware');

router.get('/', controller.list);
router.post('/', requireRole('admin'), controller.create);
router.patch('/:id', requireRole('admin'), controller.update);
router.delete('/:id', requireRole('admin'), controller.remove);
router.post('/:id/regenerate-token', requireRole('admin'), controller.regenerateToken);

module.exports = router;
