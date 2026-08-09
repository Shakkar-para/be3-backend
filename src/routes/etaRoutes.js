const express = require("express");
const router = express.Router();
const etaEngine = require("../services/etaEngine");
const trafficAdjuster = require("../services/trafficAdjuster");

// GET /api/eta/bus/:busId - Fetch live ETAs for a specific bus
router.get("/bus/:busId", (req, res) => {
  try {
    const etas = etaEngine.calculateBusETAs(req.params.busId);
    res.json({ success: true, data: etas });
  } catch (err) {
    res.status(404).json({ success: false, message: err.message });
  }
});

// GET /api/eta/route/:routeId - Fetch live ETAs for all buses on a route
router.get("/route/:routeId", (req, res) => {
  try {
    const routeEtas = etaEngine.getRouteETAs(req.params.routeId);
    res.json({ success: true, count: routeEtas.length, data: routeEtas });
  } catch (err) {
    res.status(404).json({ success: false, message: err.message });
  }
});

// POST /api/eta/traffic-update - Dynamically adjust segment congestion factor (BE-3 X-Factor)
router.post("/traffic-update", (req, res) => {
  const { fromStopId, toStopId, multiplier } = req.body;
  if (!fromStopId || !toStopId || !multiplier) {
    return res.status(400).json({ success: false, message: "fromStopId, toStopId, and multiplier are required." });
  }
  trafficAdjuster.setSegmentCongestion(fromStopId, toStopId, parseFloat(multiplier));
  res.json({ success: true, message: `Segment ${fromStopId}->${toStopId} congestion factor set to ${multiplier}` });
});

module.exports = router;
