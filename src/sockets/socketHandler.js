/**
 * Socket.io Engine & Payload Optimization (BE-1 Core Deliverable)
 * High-speed WebSocket server setup with room architecture,
 * hyper-compressed array payload processing ([lat, lng, busId, speed, timestamp]),
 * Redis Geo-Caching, and live ETA broadcasting to commuter clients.
 */

const db = require("../data/db");
const redisService = require("../services/redisService");
const etaEngine = require("../services/etaEngine");

function initSocketEngine(io) {
  io.on("connection", (socket) => {
    console.log(`[Socket.io] Client connected: ${socket.id}`);

    // Join room for a specific route (e.g. commuter tracking Route 4B)
    socket.on("join_route", (routeId) => {
      const roomName = `route_${routeId}`;
      socket.join(roomName);
      console.log(`[Socket.io] Client ${socket.id} joined room: ${roomName}`);

      // Send initial state & ETAs upon joining
      try {
        const routeETAs = etaEngine.getRouteETAs(routeId);
        socket.emit("initial_eta_update", {
          routeId,
          buses: routeETAs
        });
      } catch (err) {
        socket.emit("error", { message: err.message });
      }
    });

    /**
     * Driver Location Update Event:
     * Accepts hyper-compressed array payload: [lat, lng, busId, speed, bearing, timestamp]
     * Achieves < 0.3 KB payload size (well below the < 1 KB goal)
     */
    socket.on("driver_ping_compressed", async (compressedData) => {
      try {
        // Calculate payload size in bytes to report bandwidth meter
        const rawJsonString = JSON.stringify(compressedData);
        const payloadSizeBytes = Buffer.byteLength(rawJsonString, "utf8");

        let lat, lng, busId, speed, bearing, timestamp;

        if (Array.isArray(compressedData)) {
          // Compressed format: [lat, lng, busId, speed, bearing, timestamp]
          [lat, lng, busId, speed, bearing, timestamp] = compressedData;
        } else {
          // Object format fallback
          ({ lat, lng, busId, speed, bearing, timestamp } = compressedData);
        }

        if (!busId || lat === undefined || lng === undefined) {
          return socket.emit("error", { message: "Invalid location update payload." });
        }

        // 1. Update in-memory DB
        const updatedBus = db.updateBusLocation(busId, lat, lng, speed, bearing);
        if (!updatedBus) {
          return socket.emit("error", { message: `Bus ${busId} not found.` });
        }

        // 2. High-speed Redis GEOADD caching in RAM
        await redisService.geoAddBusLocation(busId, lat, lng);

        // 3. Compute dynamic stop-by-stop ETAs (BE-3 Engine)
        const busETAs = etaEngine.calculateBusETAs(busId);

        // 4. Construct broadcast payload with hyper-compression bandwidth metadata
        const broadcastPayload = {
          busId,
          registrationNo: updatedBus.registration_no,
          routeId: updatedBus.route_id,
          location: {
            lat: parseFloat(lat),
            lng: parseFloat(lng),
            speed: parseFloat(speed || 0),
            bearing: parseFloat(bearing || 0)
          },
          crowdStatus: updatedBus.crowd_status,
          etas: busETAs.stops,
          bandwidthUsage: {
            bytesReceived: payloadSizeBytes,
            kilobytesReceived: parseFloat((payloadSizeBytes / 1024).toFixed(3)),
            isHyperCompressed: payloadSizeBytes < 1024 // True if under 1 KB
          },
          timestamp: timestamp || new Date().toISOString()
        };

        // 5. Broadcast to all commuters watching this route room
        const roomName = `route_${updatedBus.route_id}`;
        io.to(roomName).emit("bus_location_broadcast", broadcastPayload);

        // Confirm receipt to driver with bandwidth metric
        socket.emit("ping_ack", {
          status: "SUCCESS",
          payloadBytes: payloadSizeBytes,
          message: `Location update processed (${payloadSizeBytes} Bytes / ${(payloadSizeBytes / 1024).toFixed(2)} KB)`
        });
      } catch (err) {
        console.error("[Socket.io Error]", err);
        socket.emit("error", { message: err.message });
      }
    });

    socket.on("disconnect", () => {
      console.log(`[Socket.io] Client disconnected: ${socket.id}`);
    });
  });
}

module.exports = initSocketEngine;
