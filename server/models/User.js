const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: String,
  email: {
    type: String,
    unique: true
  },
  password: String,
  role: {
    type: String,
    enum: ["user", "station_master", "admin"],
    default: "user"
  },
  managedStationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Station",
    default: null
  }
});

module.exports = mongoose.model("User", userSchema);