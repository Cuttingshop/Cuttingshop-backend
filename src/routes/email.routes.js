const express = require("express");

const emailController = require("../controllers/email.controller");

const router = express.Router();

router.post("/send", emailController.sendTextEmail);
router.post("/otp", emailController.sendOtpEmail);
router.post("/otp/verify", emailController.verifyOtp);
router.post("/booking-confirmation", emailController.sendBookingConfirmationEmail);
router.post("/partner-approval", emailController.sendPartnerApprovalEmail);

module.exports = router;
