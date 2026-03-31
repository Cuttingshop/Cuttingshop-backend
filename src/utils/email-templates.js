function buildOtpEmailTemplate({ otp, purpose }) {
  const normalizedPurpose = purpose || "verification";
  const subject = `Salon Booking ${normalizedPurpose} OTP`;
  const text =
    `Your Salon Booking ${normalizedPurpose} code is ${otp}.\n\n` +
    "Enter this OTP in the app to continue.\n\n" +
    "If you did not request this code, please ignore this email.";

  return { subject, text };
}

function buildBookingConfirmationTemplate({
  customerName,
  salonName,
  serviceName,
  bookingDate,
  bookingTime,
  bookingId,
}) {
  const subject = `Booking Confirmed${salonName ? ` at ${salonName}` : ""}`;
  const text =
    `Hi ${customerName || "there"},\n\n` +
    "Your salon booking has been confirmed.\n\n" +
    `Salon: ${salonName || "Salon Booking Partner"}\n` +
    `Service: ${serviceName || "Selected service"}\n` +
    `Date: ${bookingDate || "To be confirmed"}\n` +
    `Time: ${bookingTime || "To be confirmed"}\n` +
    `Booking ID: ${bookingId || "Not available"}\n\n` +
    "We look forward to seeing you soon.";

  return { subject, text };
}

function buildPartnerApprovalTemplate({
  partnerName,
  businessName,
  dashboardUrl,
}) {
  const subject = "Your Salon Booking Partner Account Has Been Approved";
  const text =
    `Hi ${partnerName || "Partner"},\n\n` +
    `${businessName || "Your business"} has been approved on Salon Booking.\n\n` +
    (dashboardUrl
      ? `You can now sign in and manage your salon here: ${dashboardUrl}\n\n`
      : "You can now sign in and start managing your salon listings and bookings.\n\n") +
    "Welcome aboard.";

  return { subject, text };
}

module.exports = {
  buildOtpEmailTemplate,
  buildBookingConfirmationTemplate,
  buildPartnerApprovalTemplate,
};
