/**
 * Open GTFS Feed Generator (BE-2 X-Factor Deliverable)
 * Generates General Transit Feed Specification (GTFS) standard files:
 * agency.txt, routes.txt, stops.txt, trips.txt, stop_times.txt, calendar.txt
 * and packages them into a valid GTFS transit feed ZIP archive for Google Maps integration.
 */

const archiver = require("archiver");
const db = require("../data/db");

class GTFSExporter {
  generateAgencyTxt() {
    const a = db.agency;
    return `agency_id,agency_name,agency_url,agency_timezone,agency_lang,agency_phone
"${a.agency_id}","${a.agency_name}","${a.agency_url}","${a.agency_timezone}","${a.agency_lang}","${a.agency_phone}"\n`;
  }

  generateRoutesTxt() {
    let csv = "route_id,agency_id,route_short_name,route_long_name,route_type,route_color,route_text_color\n";
    db.routes.forEach(r => {
      csv += `"${r.id}","${db.agency.agency_id}","${r.short_name}","${r.long_name}",${r.type},"${r.color}","${r.text_color}"\n`;
    });
    return csv;
  }

  generateStopsTxt() {
    let csv = "stop_id,stop_name,stop_lat,stop_lon,stop_code\n";
    db.stops.forEach(s => {
      csv += `"${s.id}","${s.name}",${s.lat},${s.lng},"${s.code}"\n`;
    });
    return csv;
  }

  generateTripsTxt() {
    let csv = "route_id,service_id,trip_id,trip_headsign\n";
    db.schedules.forEach(s => {
      const route = db.getRouteById(s.route_id);
      const headsign = route ? route.long_name : "City Service";
      csv += `"${s.route_id}","${s.service_id}","${s.trip_id}","${headsign}"\n`;
    });
    return csv;
  }

  generateStopTimesTxt() {
    let csv = "trip_id,arrival_time,departure_time,stop_id,stop_sequence\n";
    db.schedules.forEach(sch => {
      const route = db.getRouteById(sch.route_id);
      if (route) {
        route.stops.forEach((stopId, index) => {
          // Increment stop times by 8 minutes per stop in static feed
          const baseHour = parseInt(sch.start_time.split(":")[0]);
          const baseMin = parseInt(sch.start_time.split(":")[1]);
          const totalMin = baseMin + (index * 8);
          const hourStr = String(baseHour + Math.floor(totalMin / 60)).padStart(2, '0');
          const minStr = String(totalMin % 60).padStart(2, '0');
          const timeStr = `${hourStr}:${minStr}:00`;

          csv += `"${sch.trip_id}","${timeStr}","${timeStr}","${stopId}",${index + 1}\n`;
        });
      }
    });
    return csv;
  }

  generateCalendarTxt() {
    return `service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date
"DAILY",1,1,1,1,1,1,1,20260101,20261231
"WEEKDAY",1,1,1,1,1,0,0,20260101,20261231\n`;
  }

  /**
   * Pipe GTFS ZIP archive directly into an HTTP response stream
   * @param {Object} res Express HTTP response object
   */
  exportGTFSZip(res) {
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", "attachment; filename=safarsathi_gtfs.zip");

    const archive = archiver("zip", { zlib: { level: 9 } });

    archive.on("error", (err) => {
      res.status(500).send({ error: err.message });
    });

    archive.pipe(res);

    archive.append(this.generateAgencyTxt(), { name: "agency.txt" });
    archive.append(this.generateRoutesTxt(), { name: "routes.txt" });
    archive.append(this.generateStopsTxt(), { name: "stops.txt" });
    archive.append(this.generateTripsTxt(), { name: "trips.txt" });
    archive.append(this.generateStopTimesTxt(), { name: "stop_times.txt" });
    archive.append(this.generateCalendarTxt(), { name: "calendar.txt" });

    archive.finalize();
  }
}

module.exports = new GTFSExporter();
