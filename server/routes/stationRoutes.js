const express = require("express");
const router = express.Router();

const { addStation, getStations, getNearbyStations } = require("../controllers/stationController");

router.post("/add", addStation);
router.get("/nearby", getNearbyStations);
router.get("/", getStations);

module.exports = router;