const express = require('express');
const router = express.Router();
const controller = require('./user.controller');
const authenticate = require('../../middlewares/auth.middleware');
const requireRole = require('../../middlewares/role.middleware');

router.use(authenticate);
router.use(requireRole('admin')); // Hanya Admin yang bisa akses

router.get('/', controller.list);
router.post('/', controller.create);
router.patch('/:id', controller.update);
router.delete('/:id', controller.remove);

module.exports = router;