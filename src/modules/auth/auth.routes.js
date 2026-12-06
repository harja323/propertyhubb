const express = require('express');
const router = express.Router();
const controller = require('./auth.controller');
const authenticate = require('../../middlewares/auth.middleware');

router.post('/login', controller.login);
router.post('/forgot-password', controller.forgotPassword);
router.post('/reset-password', controller.resetPassword);
router.post('/change-password', authenticate, controller.changePassword);
router.post('/change-email', authenticate, controller.changeEmail);

module.exports = router;