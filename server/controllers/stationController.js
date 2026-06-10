const Station = require("../models/Station");
const Booking = require("../models/Booking");

// Haversine formula to calculate distance in km
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(2));
};

// ADD STATION
exports.addStation = async (req, res) => {
  try {
    const { name, lat, lng, chargers, chargerRates } = req.body;

    const station = new Station({
      name,
      location: { lat, lng },
      chargers,
      chargerRates
    });

    await station.save();

    res.json({ message: "Station added successfully", station });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET ALL STATIONS
exports.getStations = async (req, res) => {
  try {
    const stations = await Station.find();
    res.json(stations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET NEARBY STATIONS WITH DYNAMIC AVAILABILITY
exports.getNearbyStations = async (req, res) => {
  try {
    const { lat, lng } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ message: "Latitude and Longitude are required." });
    }

    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);

    const stations = await Station.find();
    
    // Process stations and attach distance and real-time slots availability preview
    const stationsWithDetails = await Promise.all(
      stations.map(async (station) => {
        const distance = calculateDistance(userLat, userLng, station.location.lat, station.location.lng);

        // Count active bookings (pending/charging status) to determine real-time availability
        const activeBookingsCount = await Booking.countDocuments({
          stationId: station._id,
          status: { $in: ["pending", "charging"] }
        });

        const availableSlotsCount = Math.max(0, station.chargers - activeBookingsCount);

        return {
          ...station.toObject(),
          distance,
          availableSlots: availableSlotsCount,
          isFull: availableSlotsCount === 0
        };
      })
    );

    // Sort stations by distance (closest first)
    stationsWithDetails.sort((a, b) => a.distance - b.distance);

    res.json(stationsWithDetails);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE STATION
exports.deleteStation = async (req, res) => {
  try {
    const { id } = req.params;

    const station = await Station.findById(id);
    if (!station) {
      return res.status(404).json({ message: "Station not found" });
    }

    // Check for active bookings at this station
    const activeBookings = await Booking.countDocuments({
      stationId: id,
      status: { $in: ["pending", "charging"] }
    });

    if (activeBookings > 0) {
      return res.status(400).json({
        message: `Cannot delete station. ${activeBookings} active booking(s) exist. Wait for them to complete or cancel them first.`
      });
    }

    await Station.findByIdAndDelete(id);

    res.json({ message: "Station deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};