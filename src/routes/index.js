const express = require("express");

const authRoutes = require("./auth.routes");
const adminRoutes = require("./admin.routes");
const bookingRoutes = require("./booking.routes");
const emailRoutes = require("./email.routes");
const healthRoutes = require("./health.routes");
const profileRoutes = require("./profile.routes");
const shopRoutes = require("./shop.routes");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/admin", adminRoutes);
router.use("/bookings", bookingRoutes);
router.use("/email", emailRoutes);
router.use("/health", healthRoutes);
router.use("/profile", profileRoutes);
router.use("/shops", shopRoutes);

module.exports = router;
