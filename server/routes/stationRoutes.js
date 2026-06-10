const express = require("express");
const router = express.Router();

const { addStation, getStations, getNearbyStations, deleteStation } = require("../controllers/stationController");

router.post("/add", addStation);
router.delete("/:id", deleteStation);
router.get("/nearby", getNearbyStations);
router.get("/", getStations);

module.exports = router;