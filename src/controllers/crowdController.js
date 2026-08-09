/**
 * Crowdsourced Occupancy Controller ("Waze for Buses")
 * Accepts 3-button crowd ratings (Empty / Standing / Packed) from commuter app.
 */

const db = require("../data/db");

class CrowdController {
  submitReport(req, res) {
    const { busId, rating, reporterId } = req.body;
    if (!busId || !rating) {
      return res.status(400).json({ success: false, message: "busId and rating (Empty/Standing/Packed) are required." });
    }

    const validRatings = ["Empty", "Standing", "Packed"];
    if (!validRatings.includes(rating)) {
      return res.status(400).json({ success: false, message: `Invalid rating. Must be one of: ${validRatings.join(", ")}` });
    }

    const report = db.addCrowdReport(busId, rating, reporterId || "anonymous");
    res.status(201).json({
      success: true,
      message: `Crowd rating '${rating}' recorded for Bus ${busId}`,
      data: report
    });
  }

  getReports(req, res) {
    const { busId } = req.params;
    const reports = db.crowdReports.filter(r => r.busId === busId);
    res.json({ success: true, count: reports.length, data: reports });
  }
}

module.exports = new CrowdController();
