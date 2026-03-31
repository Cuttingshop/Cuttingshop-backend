const emailService = require("../services/email.service");

async function sendTextEmail(req, res, next) {
  try {
    const result = await emailService.sendTextEmail(req.body);

    res.status(200).json({
      success: true,
      message: "Email sent successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function sendOtpEmail(req, res, next) {
  try {
    const result = await emailService.sendOtpEmail(req.body);

    res.status(200).json({
      success: true,
      message: "OTP email sent successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function verifyOtp(req, res, next) {
  try {
    const result = await emailService.verifyOtp(req.body);

    res.status(200).json({
      success: true,
      message: "OTP verified successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function sendBookingConfirmationEmail(req, res, next) {
  try {
    const result = await emailService.sendBookingConfirmationEmail(req.body);

    res.status(200).json({
      success: true,
      message: "Booking confirmation email sent successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function sendPartnerApprovalEmail(req, res, next) {
  try {
    const result = await emailService.sendPartnerApprovalEmail(req.body);

    res.status(200).json({
      success: true,
      message: "Partner approval email sent successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  sendTextEmail,
  sendOtpEmail,
  verifyOtp,
  sendBookingConfirmationEmail,
  sendPartnerApprovalEmail,
};
