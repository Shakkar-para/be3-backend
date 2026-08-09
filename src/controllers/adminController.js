/**
 * Admin CRUD Controller (BE-2 Core API Deliverable)
 * Provides REST endpoints for fleet management: routes, stops, buses, drivers, schedules.
 */

const jwt = require("jsonwebtoken");
const db = require("../data/db");

const JWT_SECRET = process.env.JWT_SECRET || "safarsathi_punjab_secret_key_2026";

class AdminController {
  // Login admin to generate JWT token
  login(req, res) {
    const { username, password } = req.body;
    if (username === "admin" && password === "admin123") {
      const token = jwt.sign({ role: "admin", username }, JWT_SECRET, { expiresIn: "24h" });
      return res.json({ success: true, token, message: "Admin authenticated successfully." });
    }
    return res.status(401).json({ success: false, message: "Invalid admin credentials." });
  }

  // Routes CRUD
  getRoutes(req, res) {
    res.json({ success: true, count: db.routes.length, data: db.routes });
  }

  createRoute(req, res) {
    const { short_name, long_name, stops, coordinates, color } = req.body;
    const newRoute = {
      id: `ROUTE_${Date.now()}`,
      short_name,
      long_name,
      type: 3,
      color: color || "FF5733",
      text_color: "FFFFFF",
      stops: stops || [],
      coordinates: coordinates || []
    };
    db.routes.push(newRoute);
    res.status(201).json({ success: true, data: newRoute });
  }

  // Stops CRUD
  getStops(req, res) {
    res.json({ success: true, count: db.stops.length, data: db.stops });
  }

  createStop(req, res) {
    const { name, lat, lng, code } = req.body;
    const newStop = {
      id: `STOP_${Date.now()}`,
      name,
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      code: code || `STOP-${Date.now().toString().slice(-4)}`
    };
    db.stops.push(newStop);
    res.status(201).json({ success: true, data: newStop });
  }

  // Buses CRUD
  getBuses(req, res) {
    res.json({ success: true, count: db.buses.length, data: db.buses });
  }

  createBus(req, res) {
    const { registration_no, route_id, driver_id, capacity } = req.body;
    const newBus = {
      id: `BUS_${Date.now()}`,
      registration_no,
      route_id: route_id || "ROUTE_4B",
      driver_id: driver_id || "DRV_01",
      status: "ACTIVE",
      capacity: capacity || 45,
      current_location: { lat: 31.6340, lng: 74.8723, speed: 0, bearing: 0 },
      crowd_status: "Seats Available",
      last_updated: new Date().toISOString()
    };
    db.buses.push(newBus);
    res.status(201).json({ success: true, data: newBus });
  }

  // Drivers CRUD
  getDrivers(req, res) {
    res.json({ success: true, count: db.drivers.length, data: db.drivers });
  }
}

module.exports = new AdminController();
