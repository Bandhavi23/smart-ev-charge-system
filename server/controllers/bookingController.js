const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Station = require("../models/Station");
const batteryCalculator = require("../utils/batteryCalculator");
const pricingServer = require("../utils/pricingServer");
const slotAllocator = require("../utils/slotAllocator");
const socketUtil = require("../utils/socket");
const notificationService = require("../utils/notificationService");

// CREATE BOOKING WITH SMART SLOT ALLOCATION & DYNAMIC PRICING
exports.createBooking = async (req, res) => {
  try {
    const {
      userId,
      stationId,
      batteryLevel,
      requiredBattery,
      chargerType,
      isEmergency
    } = req.body;

    // 1. Fetch Station
    const station = await Station.findById(stationId);
    if (!station) {
      return res.status(404).json({ message: "Station not found" });
    }

    // 2. Predict Charging Duration (batteryCalculator.js)
    const typeOfCharger = chargerType || "fast";
    const chargingTime = batteryCalculator.calculateChargingTime(
      parseFloat(batteryLevel),
      parseFloat(requiredBattery),
      typeOfCharger
    );

    // 3. Calculate Price (pricingServer.js)
    const price = pricingServer.calculatePrice(
      station,
      typeOfCharger,
      parseFloat(batteryLevel),
      parseFloat(requiredBattery),
      !!isEmergency
    );

    // 4. Smart Slot Allocation & Emergency priority handling (slotAllocator.js)
    const allocation = await slotAllocator.allocateSlot({
      station,
      chargerType: typeOfCharger,
      chargingTimeMinutes: chargingTime,
      isEmergency: !!isEmergency
    });

    const { slotNumber, startTime, endTime, shiftedBookings } = allocation;

    // 5. Create and save the booking record
    const booking = new Booking({
      userId,
      stationId,
      batteryLevel: parseFloat(batteryLevel),
      requiredBattery: parseFloat(requiredBattery),
      chargerType: typeOfCharger,
      chargingTime,
      price,
      isEmergency: !!isEmergency,
      slotNumber,
      startTime,
      endTime,
      status: "pending"
    });

    await booking.save();

    // 6. Broadcast updated slot layout in real-time
    const io = socketUtil.getIO();
    io.emit("slotUpdated", {
      stationId: station._id,
      slotNumber,
      startTime,
      endTime,
      status: "occupied",
      isEmergency: !!isEmergency
    });

    // 7. Dispatch confirmation notification
    notificationService.sendNotification({
      type: "confirmation",
      userId,
      bookingId: booking._id,
      message: `Success! Booking confirmed at ${station.name}. Slot #${slotNumber} is assigned from ${startTime.toLocaleTimeString()} to ${endTime.toLocaleTimeString()}. Estim. Time: ${chargingTime} mins. Cost: $${price}.`,
      data: {
        stationName: station.name,
        slotNumber,
        startTime,
        endTime,
        price
      }
    });

    // 8. Schedule No-Show Cancellation Check
    const gracePeriodMs = 60 * 1000; // 1 minute grace period
    const timeUntilCheck = (startTime.getTime() - Date.now()) + gracePeriodMs;
    
    if (timeUntilCheck > 0) {
      setTimeout(async () => {
        try {
          const currentBooking = await Booking.findById(booking._id);
          if (currentBooking && currentBooking.status === "pending") {
            currentBooking.status = "cancelled";
            await currentBooking.save();

            // Broadcast slot is free
            io.emit("slotUpdated", {
              stationId: currentBooking.stationId,
              slotNumber: currentBooking.slotNumber,
              status: "free"
            });

            // Notify user of cancellation due to no-show
            notificationService.sendNotification({
              type: "alert",
              userId: currentBooking.userId,
              bookingId: currentBooking._id,
              message: `Your booking at ${station.name} for slot #${slotNumber} was automatically cancelled due to a no-show.`,
              data: {}
            });
          }
        } catch (err) {
          console.error("Error in no-show automatic cancellation:", err);
        }
      }, timeUntilCheck);
    }

    res.json({
      message: "Booking created and slot allocated successfully",
      booking,
      shiftedBookings
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET BOOKINGS
exports.getBookings = async (req, res) => {
  try {
    // Optional query filter by user
    const filter = {};
    if (req.query.userId) {
      filter.userId = req.query.userId;
    }
    if (req.query.stationId) {
      filter.stationId = req.query.stationId;
    }

    const bookings = await Booking.find(filter)
      .populate("userId", "name email")
      .populate("stationId", "name location chargers")
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const executeCheckIn = async (bookingId) => {
  const booking = await Booking.findById(bookingId).populate("stationId");
  if (!booking) {
    throw new Error("Booking not found");
  }

  if (booking.status !== "pending") {
    throw new Error(`Cannot check-in. Booking is currently ${booking.status}.`);
  }

  // Update state to charging
  booking.status = "charging";
  // Scale charging duration for demo: 1 min of booking = 1 second of real time
  const now = new Date();
  const durationMs = booking.chargingTime * 1000; // 30 minutes = 30 seconds
  booking.startTime = now;
  booking.endTime = new Date(now.getTime() + durationMs);

  await booking.save();

  // Increment occupiedSlots for the station
  await Station.findByIdAndUpdate(booking.stationId._id, {
    $inc: { occupiedSlots: 1 }
  });

  // Broadcast socket slot event
  const io = socketUtil.getIO();
  io.emit("slotUpdated", {
    stationId: booking.stationId._id,
    slotNumber: booking.slotNumber,
    status: "charging"
  });

  // Notify user
  notificationService.sendNotification({
    type: "chargingStarted",
    userId: booking.userId,
    bookingId: booking._id,
    message: `Your charging session has started successfully! Timer running: ${booking.chargingTime} mins.`,
    data: {
      endTime: booking.endTime
    }
  });

  // Simulation: Setup timer to complete the session automatically in scaled seconds
  setTimeout(async () => {
    try {
      const activeBooking = await Booking.findById(booking._id);
      if (activeBooking && activeBooking.status === "charging") {
        activeBooking.status = "completed";
        await activeBooking.save();

        // Decrement occupiedSlots
        await Station.findByIdAndUpdate(activeBooking.stationId, {
          $inc: { occupiedSlots: -1 }
        });

        // Broadcast socket event
        io.emit("slotUpdated", {
          stationId: activeBooking.stationId,
          slotNumber: activeBooking.slotNumber,
          status: "free"
        });

        // Send notification
        notificationService.sendNotification({
          type: "chargingCompleted",
          userId: activeBooking.userId,
          bookingId: activeBooking._id,
          message: `Charging completed! Thank you for using our EV Charging System.`,
          data: {}
        });
      }
    } catch (err) {
      console.error("Error in automated charging session completion:", err);
    }
  }, durationMs); // Trigger in durationMs (seconds scaled for demo)

  return booking;
};

// CHECK-IN (USER ARRIVED AT STATION)
exports.checkInBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await executeCheckIn(id);
    res.json({ message: "Check-in successful, charging session started.", booking });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// QR CODE CHECK-IN (STATION MASTER SCAN)
exports.qrScanCheckIn = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await executeCheckIn(id);
    res.json({
      message: "QR Verified! Vehicle successfully checked-in.",
      booking,
      slotNumber: booking.slotNumber,
      stationName: booking.stationId?.name || "EV Station"
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// CANCEL BOOKING
exports.cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const previousStatus = booking.status;
    booking.status = "cancelled";
    await booking.save();

    // If it was already active charging, decrement occupied slots
    if (previousStatus === "charging") {
      await Station.findByIdAndUpdate(booking.stationId, {
        $inc: { occupiedSlots: -1 }
      });
    }

    // Broadcast socket event
    const io = socketUtil.getIO();
    io.emit("slotUpdated", {
      stationId: booking.stationId,
      slotNumber: booking.slotNumber,
      status: "free"
    });

    // Notify cancellation
    notificationService.sendNotification({
      type: "cancellation",
      userId: booking.userId,
      bookingId: booking._id,
      message: `Booking cancelled successfully.`,
      data: {}
    });

    res.json({ message: "Booking cancelled successfully", booking });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ADMIN ANALYTICS DASHBOARD
exports.getAdminAnalytics = async (req, res) => {
  try {
    const { stationId } = req.query;

    const baseMatch = { status: { $ne: "cancelled" } };
    const queryFilter = {};

    if (stationId) {
      baseMatch.stationId = new mongoose.Types.ObjectId(stationId);
      queryFilter.stationId = stationId;
    }

    // 1. Total Bookings
    const totalBookings = await Booking.countDocuments(queryFilter);

    // 2. Revenue (Excluding Cancelled Bookings)
    const revenueResult = await Booking.aggregate([
      { $match: baseMatch },
      { $group: { _id: null, total: { $sum: "$price" } } }
    ]);
    const totalRevenue = revenueResult.length > 0 ? parseFloat(revenueResult[0].total.toFixed(2)) : 0;

    // 3. Peak Booking Hours
    const peakHours = await Booking.aggregate([
      { $match: baseMatch },
      {
        $project: {
          hour: { $hour: { date: "$startTime", timezone: "+05:30" } }
        }
      },
      { $group: { _id: "$hour", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // 4. Station Performance
    const stationStats = await Booking.aggregate([
      { $match: baseMatch },
      {
        $group: {
          _id: "$stationId",
          bookingsCount: { $sum: 1 },
          revenue: { $sum: "$price" },
          activeRequests: {
            $sum: { $cond: [{ $eq: ["$status", "charging"] }, 1, 0] }
          },
          pendingRequests: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] }
          }
        }
      },
      {
        $lookup: {
          from: "stations",
          localField: "_id",
          foreignField: "_id",
          as: "stationDetails"
        }
      },
      { $unwind: "$stationDetails" },
      {
        $project: {
          _id: 1,
          bookingsCount: 1,
          revenue: { $round: ["$revenue", 2] },
          activeRequests: 1,
          pendingRequests: 1,
          name: "$stationDetails.name",
          chargers: "$stationDetails.chargers"
        }
      }
    ]);

    // 5. Recent Bookings
    const recentBookings = await Booking.find(queryFilter)
      .populate("userId", "name email")
      .populate("stationId", "name")
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      metrics: {
        totalBookings,
        totalRevenue,
        peakHours,
        stationStats
      },
      recentBookings
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};