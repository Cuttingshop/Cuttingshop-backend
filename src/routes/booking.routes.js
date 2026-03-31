const express = require("express");

const bookingController = require("../controllers/booking.controller");
const { requireAuth } = require("../middlewares/auth.middleware");

const router = express.Router();

router.post("/slots/:slotId/lock", requireAuth, bookingController.lockSlotForPayment);
router.post("/slots/:slotId/release", requireAuth, bookingController.releaseSlotLock);
router.get("/me", requireAuth, bookingController.listMyBookings);
router.get("/:bookingId", requireAuth, bookingController.getMyBookingDetails);
router.post("/", requireAuth, bookingController.createBooking);

module.exports = router;
