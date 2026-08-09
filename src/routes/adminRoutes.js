const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");

router.post("/login", adminController.login);

router.get("/routes", adminController.getRoutes);
router.post("/routes", adminController.createRoute);

router.get("/stops", adminController.getStops);
router.post("/stops", adminController.createStop);

router.get("/buses", adminController.getBuses);
router.post("/buses", adminController.createBus);

router.get("/drivers", adminController.getDrivers);

module.exports = router;
