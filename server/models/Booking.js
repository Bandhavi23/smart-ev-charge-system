const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  stationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Station",
    required: true
  },
  batteryLevel: {
    type: Number,
    required: true
  },
  requiredBattery: {
    type: Number,
    required: true
  },
  chargerType: {
    type: String,
    enum: ["slow", "fast", "superfast"],
    default: "fast"
  },
  chargingTime: {
    type: Number, // in minutes
    required: true
  },
  price: {
    type: Number, // final calculated price in USD/currency
    required: true
  },
  isEmergency: {
    type: Boolean,
    default: false
  },
  slotNumber: {
    type: Number,
    default: 1
  },
  status: {
    type: String,
    enum: ["pending", "charging", "completed", "cancelled"],
    default: "pending"
  },
  startTime: {
    type: Date
  },
  endTime: {
    type: Date
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("Booking", bookingSchema);