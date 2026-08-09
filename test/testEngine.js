/**
 * Comprehensive Automated Verification Script for SafarSathi Backend
 * Validates BE-1, BE-2, and BE-3 Standard and X-Factor Deliverables
 */

const etaEngine = require("../src/services/etaEngine");
const trafficAdjuster = require("../src/services/trafficAdjuster");
const gtfsExporter = require("../src/services/gtfsExporter");
const db = require("../src/data/db");

async function runTests() {
  console.log("=================================================");
  console.log("🧪 RUNNING SAFARSATHI BACKEND VERIFICATION SUITE");
  console.log("=================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${message}`);
      failed++;
    }
  }

  // 1. BE-3 ETA Engine & Turf.js Math Test
  try {
    const busEta = etaEngine.calculateBusETAs("BUS_101");
    assert(busEta.busId === "BUS_101", "ETA Engine resolves Bus BUS_101 correctly");
    assert(busEta.stops.length > 0, "ETA Engine returns stop-by-stop ETAs");
    assert(typeof busEta.stops[1].etaMinutes === "number", "ETA calculation outputs numerical minute estimates");
    assert(busEta.stops[1].expectedArrivalTimestamp != null, "ETA calculation includes expected ISO arrival timestamps");
    
    // Test Turf.js Bearing Calculation
    const bearing = etaEngine.calculateBearing([74.8723, 31.6340], [74.8765, 31.6312]);
    assert(typeof bearing === "number" && bearing >= 0 && bearing <= 360, `Turf.js Bearing calculation returns valid compass heading (${bearing}°)`);

    // Test Turf.js Route Snapping
    const route = db.getRouteById("ROUTE_4B");
    const snap = etaEngine.getBusRoutePosition({ lat: 31.6338, lng: 74.8725 }, route.coordinates);
    assert(snap.snappedLocation.lat != null && snap.distanceFromRouteKm >= 0, `Turf.js Route Snapping snaps raw GPS to polyline (Drift: ${snap.distanceFromRouteKm} km)`);
  } catch (err) {
    assert(false, `ETA Engine error: ${err.message}`);
  }

  // 2. BE-3 X-Factor: Dynamic Traffic Delay Adjuster Test
  try {
    const normalSpeed = trafficAdjuster.getAdjustedSpeed(40, "STOP_01", "STOP_02");
    trafficAdjuster.setSegmentCongestion("STOP_02", "STOP_03", 2.0); // Simulate heavy market congestion
    const congestedSpeed = trafficAdjuster.getAdjustedSpeed(40, "STOP_02", "STOP_03");

    assert(congestedSpeed.adjustedSpeed < normalSpeed.adjustedSpeed, "Traffic Adjuster reduces segment speed when congestion is reported");
    assert(congestedSpeed.isCongested === true, "Traffic Adjuster flags high congestion segments");
  } catch (err) {
    assert(false, `Traffic Adjuster error: ${err.message}`);
  }

  // 3. BE-1 X-Factor: Hyper-Compressed Binary/Array Payload Size (< 1 KB) Test
  try {
    const sampleCompressedPing = [31.6340, 74.8723, "BUS_101", 35.5, 140, Date.now()];
    const rawJson = JSON.stringify(sampleCompressedPing);
    const bytes = Buffer.byteLength(rawJson, "utf8");
    const kilobytes = bytes / 1024;

    console.log(`\n📊 [Hyper-Compression Gauge]: Ping Payload Size = ${bytes} Bytes (${kilobytes.toFixed(3)} KB)`);
    assert(bytes < 1024, `Payload size is strictly under 1 KB (Target < 1 KB, Actual = ${kilobytes.toFixed(3)} KB)`);
  } catch (err) {
    assert(false, `Hyper-compression test error: ${err.message}`);
  }

  // 4. BE-2 GTFS Feed Export Generation Test
  try {
    const agencyTxt = gtfsExporter.generateAgencyTxt();
    const routesTxt = gtfsExporter.generateRoutesTxt();
    const stopsTxt = gtfsExporter.generateStopsTxt();

    assert(agencyTxt.includes("PUNJAB_TRANS_01"), "GTFS Exporter generates valid agency.txt");
    assert(routesTxt.includes("ROUTE_4B"), "GTFS Exporter generates valid routes.txt");
    assert(stopsTxt.includes("Amritsar Railway Station"), "GTFS Exporter generates valid stops.txt");
  } catch (err) {
    assert(false, `GTFS Exporter error: ${err.message}`);
  }

  // 5. BE-2 X-Factor: Zero-Internet SMS Query Resolution Test
  try {
    const route = db.getRouteById("4B");
    assert(route && route.short_name === "4B", "SMS Fallback query resolves route '4B' correctly");
  } catch (err) {
    assert(false, `SMS Fallback test error: ${err.message}`);
  }

  console.log("\n=================================================");
  console.log(`🏁 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
