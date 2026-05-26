const express = require("express");
const router = express.Router();

const {
  createBooking,
  getBookings,
  checkInBooking,
  qrScanCheckIn,
  cancelBooking,
  getAdminAnalytics
} = require("../controllers/bookingController");

router.post("/create", createBooking);
router.get("/", getBookings);
router.put("/:id/check-in", checkInBooking);
router.put("/:id/qr-scan", qrScanCheckIn);
router.put("/:id/cancel", cancelBooking);
router.get("/analytics", getAdminAnalytics);

module.exports = router;