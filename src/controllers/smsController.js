/**
 * Zero-Internet SMS Endpoint Controller (BE-2 X-Factor Deliverable)
 * Processes incoming SMS webhooks (e.g. from Fast2SMS or Twilio).
 * Commuters without internet text "BUS <Route>" (e.g. "BUS 4B") and receive instant ETAs via SMS.
 */

const db = require("../data/db");
const etaEngine = require("../services/etaEngine");

class SMSController {
  /**
   * SMS Webhook Query Handler
   * Accepts SMS body (e.g. "BUS 4B", "BUS 101", "STOP ASR-RS") and sender phone number
   */
  handleIncomingSMS(req, res) {
    const data = { ...req.query, ...req.body };
    const textQuery = (data.Body || data.message || data.body || "").trim().toUpperCase();
    const sender = data.From || data.phone || "Unknown";

    console.log(`[SMS Webhook] Received query from ${sender}: "${textQuery}"`);

    // Parse query format: "BUS <Route>" (e.g. "BUS 4B" or "BUS 101")
    if (textQuery.startsWith("BUS")) {
      const parts = textQuery.split(/\s+/);
      const routeQuery = parts[1] ? parts[1] : "";

      const route = db.getRouteById(routeQuery);
      if (!route) {
        return res.send(`[SafarSathi SMS] Route '${routeQuery}' not found. Text 'BUS 4B' or 'BUS 101' for live ETAs.`);
      }

      const activeBuses = db.getBusByRoute(route.id);
      if (activeBuses.length === 0) {
        return res.send(`[SafarSathi SMS] Route ${route.short_name}: No active buses right now. Next scheduled departure at 08:00 AM.`);
      }

      // Compute live ETAs for first active bus on route (BE-3 Engine)
      const busEta = etaEngine.calculateBusETAs(activeBuses[0].id);
      const upcomingStops = busEta.stops.filter(s => s.status !== "PASSED").slice(0, 3);

      let smsResponse = `SafarSathi Bus ${busEta.routeShortName} (${busEta.registrationNo}):\n`;
      upcomingStops.forEach(s => {
        smsResponse += `• ${s.stopName}: ${s.etaMinutes} min (${s.distanceKm}km)\n`;
      });
      smsResponse += `Occupancy: ${busEta.crowdStatus}`;

      return res.type("text/plain").send(smsResponse);
    }

    // Default help instructions
    return res.type("text/plain").send(
      `[SafarSathi SMS Service]\nText 'BUS <Route>' (e.g. BUS 4B) to get instant live ETA without internet.\nEmergency Helpline: 1800-180-2345`
    );
  }
}

module.exports = new SMSController();
