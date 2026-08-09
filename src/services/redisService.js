/**
 * Redis Spatial Caching Layer (BE-1 & BE-3 Integration)
 * Uses Redis GEOADD and GEOPOS for sub-100ms spatial location lookups in RAM,
 * with graceful in-memory RAM fallback when Redis server is offline.
 */

class RedisService {
  constructor() {
    this.isConnected = false;
    this.redisClient = null;
    // Fallback in-memory geo spatial store when Redis is not running
    this.inMemoryGeoStore = new Map();
  }

  async initRedis(redisUrl = process.env.REDIS_URL || "redis://localhost:6379") {
    try {
      const { createClient } = require("redis");
      this.redisClient = createClient({ url: redisUrl });

      this.redisClient.on("error", (err) => {
        // Silently handle connection error and fallback to in-memory mode
        this.isConnected = false;
      });

      this.redisClient.on("connect", () => {
        console.log("[Redis] Connected successfully to Redis server.");
        this.isConnected = true;
      });

      await this.redisClient.connect().catch(() => {
        console.log("[Redis] Could not connect to external Redis server. Operating in high-speed In-Memory Geo-Cache mode.");
        this.isConnected = false;
      });
    } catch (e) {
      console.log("[Redis] Redis library not initialized. Operating in In-Memory Geo-Cache mode.");
      this.isConnected = false;
    }
  }

  /**
   * GEOADD: Store bus spatial location in RAM
   * @param {string} busId 
   * @param {number} lat 
   * @param {number} lng 
   */
  async geoAddBusLocation(busId, lat, lng) {
    const key = "active_buses_spatial";
    if (this.isConnected && this.redisClient) {
      try {
        await this.redisClient.geoAdd(key, {
          longitude: parseFloat(lng),
          latitude: parseFloat(lat),
          member: busId
        });
        return;
      } catch (err) {
        this.isConnected = false;
      }
    }

    // In-memory spatial store fallback
    this.inMemoryGeoStore.set(busId, {
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      updatedAt: Date.now()
    });
  }

  /**
   * GEOPOS: Fetch bus spatial location from RAM (sub-100ms latency)
   * @param {string} busId 
   */
  async geoGetBusLocation(busId) {
    const key = "active_buses_spatial";
    if (this.isConnected && this.redisClient) {
      try {
        const pos = await this.redisClient.geoPos(key, busId);
        if (pos && pos[0]) {
          return { lng: parseFloat(pos[0].longitude), lat: parseFloat(pos[0].latitude) };
        }
      } catch (err) {
        this.isConnected = false;
      }
    }

    // In-memory fallback lookup
    const pos = this.inMemoryGeoStore.get(busId);
    if (pos) {
      return { lng: pos.lng, lat: pos.lat };
    }
    return null;
  }
}

module.exports = new RedisService();
