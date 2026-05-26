const Booking = require("../models/Booking");
const notificationService = require("./notificationService");

/**
 * Returns the slot numbers that correspond to a specific charger type for a station.
 * Partition strategy:
 * - Slow: Slot 1 to floor(chargers * 0.2)
 * - Superfast: Slot chargers - floor(chargers * 0.2) + 1 to chargers
 * - Fast: Remaining slots
 */
const getEligibleSlots = (chargersCount, chargerType) => {
  const chargers = chargersCount || 5;
  const count20 = Math.max(1, Math.floor(chargers * 0.2));
  
  const slowSlots = [];
  for (let i = 1; i <= count20; i++) {
    slowSlots.push(i);
  }

  const superfastSlots = [];
  for (let i = chargers - count20 + 1; i <= chargers; i++) {
    superfastSlots.push(i);
  }

  const fastSlots = [];
  for (let i = count20 + 1; i <= chargers - count20; i++) {
    fastSlots.push(i);
  }

  // Fallback if fastSlots is empty because chargers is too small
  if (fastSlots.length === 0) {
    for (let i = 1; i <= chargers; i++) {
      if (!slowSlots.includes(i) && !superfastSlots.includes(i)) {
        fastSlots.push(i);
      }
    }
  }

  // If still empty or double-booked, just distribute logically
  if (chargerType === "slow") return slowSlots;
  if (chargerType === "superfast") return superfastSlots.length > 0 ? superfastSlots : [chargers];
  return fastSlots.length > 0 ? fastSlots : Array.from({ length: chargers }, (_, idx) => idx + 1).filter(s => !slowSlots.includes(s));
};

/**
 * Smart Slot Allocation Engine
 */
exports.allocateSlot = async ({ station, chargerType, chargingTimeMinutes, isEmergency }) => {
  const now = new Date();
  const chargingTimeMs = chargingTimeMinutes * 60 * 1000;
  
  // 1. Get eligible slot numbers for this charger type
  const eligibleSlots = getEligibleSlots(station.chargers, chargerType);
  
  // 2. Fetch all active (pending or charging) bookings for this station
  const activeBookings = await Booking.find({
    stationId: station._id,
    status: { $in: ["pending", "charging"] }
  });

  if (isEmergency) {
    // --- EMERGENCY ALLOCATION LOGIC ---
    // Priority: Starts immediately (now)
    const emergencyStart = new Date(now.getTime() + 1000); // add 1 sec buffer
    const emergencyEnd = new Date(emergencyStart.getTime() + chargingTimeMs);
    
    let chosenSlot = eligibleSlots[0];
    let slotsBookingOverlaps = [];

    // Search for a slot that is completely free starting now, to avoid shifting if possible
    for (const slotNum of eligibleSlots) {
      const overlaps = activeBookings.filter(b => 
        b.slotNumber === slotNum && 
        ((b.startTime <= emergencyEnd && b.endTime >= emergencyStart))
      );
      if (overlaps.length === 0) {
        // Perfect slot! Completely free.
        return {
          slotNumber: slotNum,
          startTime: emergencyStart,
          endTime: emergencyEnd,
          shiftedBookings: []
        };
      }
      // Track overlaps to choose the slot with the minimum booking disruption
      slotsBookingOverlaps.push({ slotNum, overlaps });
    }

    // Sort by number of overlaps to minimize shifting disruption
    slotsBookingOverlaps.sort((a, b) => a.overlaps.length - b.overlaps.length);
    chosenSlot = slotsBookingOverlaps[0].slotNum;
    const overlappingBookingsOnSlot = slotsBookingOverlaps[0].overlaps;

    // Shift bookings in a cascading fashion
    const bookingsToShift = activeBookings
      .filter(b => b.slotNumber === chosenSlot && b.endTime > emergencyStart)
      .sort((a, b) => a.startTime - b.startTime);

    const shiftedBookings = [];
    let nextAvailableTime = new Date(emergencyEnd.getTime() + 1000); // 1 sec gap

    for (const booking of bookingsToShift) {
      if (booking.startTime < nextAvailableTime) {
        // Shift booking forward
        const durationMs = booking.endTime.getTime() - booking.startTime.getTime();
        const oldStart = booking.startTime;
        
        booking.startTime = new Date(nextAvailableTime.getTime());
        booking.endTime = new Date(nextAvailableTime.getTime() + durationMs);
        
        // Save the booking's new times to the DB
        await booking.save();
        
        shiftedBookings.push({
          bookingId: booking._id,
          userId: booking.userId,
          oldStart,
          newStart: booking.startTime
        });

        // Notify user about the schedule shift
        notificationService.sendNotification({
          type: "alert",
          userId: booking.userId,
          bookingId: booking._id,
          message: `URGENT: Your charging booking at slot #${chosenSlot} has been shifted to ${booking.startTime.toLocaleTimeString()} due to an emergency override.`,
          data: {
            oldStart,
            newStart: booking.startTime,
            slotNumber: chosenSlot
          }
        });

        nextAvailableTime = new Date(booking.endTime.getTime() + 1000);
      } else {
        // It starts after our buffer, but we update nextAvailableTime in case there are subsequent overlaps
        nextAvailableTime = new Date(booking.endTime.getTime() + 1000);
      }
    }

    return {
      slotNumber: chosenSlot,
      startTime: emergencyStart,
      endTime: emergencyEnd,
      shiftedBookings
    };

  } else {
    // --- NORMAL ALLOCATION LOGIC ---
    // Search for the earliest time >= now where the slot is unoccupied for chargingTimeMinutes
    let bestSlot = null;
    let bestStartTime = null;
    let bestEndTime = null;

    for (const slotNum of eligibleSlots) {
      // Get all active bookings on this slot, sorted by start time
      const slotBookings = activeBookings
        .filter(b => b.slotNumber === slotNum)
        .sort((a, b) => a.startTime - b.startTime);

      let testStart = new Date(now.getTime() + 60 * 1000); // start testing from now + 1 min buffer
      let testEnd = new Date(testStart.getTime() + chargingTimeMs);
      let found = false;

      while (!found) {
        // Find if any booking overlaps with [testStart, testEnd]
        const overlap = slotBookings.find(b => 
          (b.startTime < testEnd && b.endTime > testStart)
        );

        if (overlap) {
          // Jump testStart to the end of the overlapping booking + 1 min buffer and re-evaluate
          testStart = new Date(overlap.endTime.getTime() + 60 * 1000);
          testEnd = new Date(testStart.getTime() + chargingTimeMs);
        } else {
          found = true;
        }
      }

      if (!bestStartTime || testStart < bestStartTime) {
        bestStartTime = testStart;
        bestEndTime = testEnd;
        bestSlot = slotNum;
      }
    }

    return {
      slotNumber: bestSlot,
      startTime: bestStartTime,
      endTime: bestEndTime,
      shiftedBookings: []
    };
  }
};
