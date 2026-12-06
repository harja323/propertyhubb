const express = require('express');
const router = express.Router();
const controller = require('./calendar.controller');
const authenticate = require('../../middlewares/auth.middleware');

router.use(authenticate);
router.get('/', controller.getCalendar);

module.exports = router;
