const express = require("express");
const router = express.Router();
const controller = require("./dashboard.controller");
const authenticate = require("../../middlewares/auth.middleware");

router.use(authenticate);
router.get("/stats", controller.getStats);
router.get("/report", controller.getCustomReport);

module.exports = router;