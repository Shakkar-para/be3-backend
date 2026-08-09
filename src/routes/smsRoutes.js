const express = require("express");
const router = express.Router();
const smsController = require("../controllers/smsController");

// POST & GET /api/sms/query - Webhook for Zero-Internet SMS Fallback (BE-2 X-Factor)
router.post("/query", smsController.handleIncomingSMS);
router.get("/query", smsController.handleIncomingSMS);

module.exports = router;
