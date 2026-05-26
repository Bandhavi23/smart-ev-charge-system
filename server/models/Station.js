const mongoose = require("mongoose");

const stationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  chargers: {
    type: Number,
    default: 5
  },
  occupiedSlots: {
    type: Number,
    default: 0
  },
  chargerRates: {
    slow: { type: Number, default: 0.15 }, // price per kWh or per minute
    fast: { type: Number, default: 0.30 },
    superfast: { type: Number, default: 0.50 }
  }
});

module.exports = mongoose.model("Station", stationSchema);