# SafarSathi Backend (Node.js & Socket.io)

**Punjab Govt Hackathon Challenge (IDSVH26003): Real-Time Public Transport Tracking for Small Cities**

This codebase implements the complete backend architecture for **SafarSathi**, integrating **BE-1 (Real-Time Engine & Optimization)**, **BE-2 (Core API, GTFS & SMS Fallback)**, and **BE-3 (ETA Engine & Infrastructure Lead)**.

---

## 🚀 Key Features & Deliverables

### BE-3: ETA Engine & Infrastructure Lead (Primary Role)
- **Geospatial Math**: Powered by `@turf/turf` for polyline route snapping, along-route distance calculation, and speed/bearing estimation.
- **Dynamic Traffic Delay Adjuster (X-Factor Deliverable)**: Modifies stop ETAs based on time-of-day peak windows and segment congestion coefficients.
- **Deployment & Cloud Infrastructure**: Containerized with `Dockerfile` and `docker-compose.yml` for instant deployment on Render/Railway/AWS EC2.

### BE-1: Real-Time Engine & Optimization Lead
- **Hyper-Compressed Binary/Array Payloads (X-Factor Deliverable)**: Accepts array-based driver pings `[lat, lng, busId, speed, bearing, timestamp]` taking **< 0.3 KB** per update (well below the 1 KB hackathon requirement). Includes live bandwidth meter metadata.
- **Redis Spatial Caching**: Uses `GEOADD` and `GEOPOS` in RAM with automatic in-memory fallback when Redis is absent.
- **Socket.io WebSockets**: Room-based architecture (`route_<id>`) for real-time location and ETA broadcasts to Flutter mobile and web apps.

### BE-2: Core API, DB Architect & SMS Fallback
- **GTFS Exporter API (X-Factor Deliverable)**: Endpoint `/api/gtfs/export` returning valid GTFS transit feed ZIP archives (`agency.txt`, `routes.txt`, `stops.txt`, `trips.txt`, `stop_times.txt`, `calendar.txt`).
- **Zero-Internet SMS Endpoint (X-Factor Deliverable)**: Webhook `/api/sms/query` accepting SMS queries like `BUS 4B` or `BUS 101` and returning instant plain text ETAs for commuters without internet.
- **REST Endpoints & JWT Auth**: CRUD management for routes, stops, buses, drivers, and schedules.

---

## 🛠️ Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run automated test suite
npm test

# 3. Start development server
npm run dev
```

The server will start on `http://localhost:3000` with WebSocket support on `ws://localhost:3000`.

---

## 📡 API Reference

- `GET /health`: System diagnostic health status.
- `GET /api/eta/bus/:busId`: Live stop-by-stop ETAs for a bus.
- `GET /api/eta/route/:routeId`: Live ETAs for all buses on a route.
- `POST /api/sms/query`: Zero-Internet SMS webhook (`Body: BUS 4B`).
- `GET /api/gtfs/export`: Download GTFS transit feed ZIP file.
- `POST /api/crowd/report`: Submit crowdsourced occupancy rating (`Empty`, `Standing`, `Packed`).
- `POST /api/admin/login`: Obtain JWT token (`username: admin`, `password: admin123`).
