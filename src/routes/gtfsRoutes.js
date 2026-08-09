const express = require("express");
const router = express.Router();
const gtfsExporter = require("../services/gtfsExporter");

// GET /api/gtfs/export - Download standardized GTFS transit feed ZIP feed (BE-2 X-Factor)
router.get("/export", (req, res) => {
  gtfsExporter.exportGTFSZip(res);
});

module.exports = router;
