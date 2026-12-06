const express = require('express');
const router = express.Router();
const controller = require('./booking.controller');
const authenticate = require('../../middlewares/auth.middleware');
const requireRole = require('../../middlewares/role.middleware');

router.use(authenticate);

router.get('/', controller.list);
router.get('/:id', controller.getById);
router.post('/', controller.create);
router.patch('/:id', controller.update);
router.post('/:id/check-in', controller.checkIn);
router.post('/:id/check-out', controller.checkOut);
router.post('/:id/cancel', requireRole('admin'), controller.cancel);
router.delete('/:id', requireRole('admin'), controller.remove);

module.exports = router;
