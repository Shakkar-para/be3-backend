const express = require("express");
const router = express.Router();
const crowdController = require("../controllers/crowdController");

router.post("/report", crowdController.submitReport);
router.get("/reports/:busId", crowdController.getReports);

module.exports = router;
