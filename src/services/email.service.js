const { sendEmail } = require("../utils/mailer");
const { createHttpError } = require("../utils/create-http-error");
const {
  buildOtpEmailTemplate,
  buildBookingConfirmationTemplate,
  buildPartnerApprovalTemplate,
} = require("../utils/email-templates");
const { prisma } = require("../config/db");
const { env } = require("../config/env");
const bcrypt = require("bcrypt");

function validateEmailAddress(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function ensurePrismaIsReady() {
  if (!prisma) {
    throw createHttpError("Database connection is not configured.", 500);
  }
}

function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function buildOtpExpiryDate() {
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + env.otpExpiresInMinutes);
  return expiresAt;
}

function isDevelopmentMode() {
  return env.nodeEnv !== "production";
}

async function sendTextEmail(payload) {
  const to = payload.to?.trim().toLowerCase();
  const subject = payload.subject?.trim();
  const text = payload.text?.trim();

  if (!to || !subject || !text) {
    throw createHttpError("Recipient email, subject, and text are required.", 400);
  }

  if (!validateEmailAddress(to)) {
    throw createHttpError("Please provide a valid recipient email address.", 400);
  }

  const delivery = await sendEmail(to, subject, text);

  return {
    to,
    subject,
    delivery,
  };
}

async function sendOtpEmail(payload) {
  ensurePrismaIsReady();

  const to = payload.to?.trim().toLowerCase();
  const otp = payload.otp?.trim() || generateOtp();
  const purpose = payload.purpose?.trim().toLowerCase() || "verification";

  if (!to) {
    throw createHttpError("Recipient email is required.", 400);
  }

  if (!validateEmailAddress(to)) {
    throw createHttpError("Please provide a valid recipient email address.", 400);
  }

  const otpHash = await bcrypt.hash(otp, 10);
  const expiresAt = buildOtpExpiryDate();

  await prisma.verificationOtp.updateMany({
    where: {
      email: to,
      purpose,
      verifiedAt: null,
    },
    data: {
      verifiedAt: new Date(),
    },
  });

  await prisma.verificationOtp.create({
    data: {
      email: to,
      purpose,
      otpHash,
      expiresAt,
    },
  });

  const { subject, text } = buildOtpEmailTemplate({ otp, purpose });
  let delivery = null;
  let deliveryError = null;

  try {
    delivery = await sendEmail(to, subject, text);
  } catch (error) {
    deliveryError = error.message;

    if (!isDevelopmentMode()) {
      throw error;
    }

    console.warn(
      `[DEV OTP FALLBACK] purpose=${purpose} email=${to} otp=${otp} reason=${deliveryError}`
    );
  }

  return {
    to,
    purpose,
    expiresAt,
    delivery,
    deliveryError,
    devOtp: isDevelopmentMode() ? otp : undefined,
    usedDevelopmentFallback: Boolean(deliveryError && isDevelopmentMode()),
  };
}

async function verifyOtp(payload) {
  ensurePrismaIsReady();

  const email = payload.email?.trim().toLowerCase();
  const otp = payload.otp?.trim();
  const purpose = payload.purpose?.trim().toLowerCase() || "verification";

  if (!email || !otp) {
    throw createHttpError("Email and OTP are required.", 400);
  }

  if (!validateEmailAddress(email)) {
    throw createHttpError("Please provide a valid recipient email address.", 400);
  }

  const otpRecord = await prisma.verificationOtp.findFirst({
    where: {
      email,
      purpose,
      verifiedAt: null,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (!otpRecord) {
    throw createHttpError("No OTP request found for this email.", 404);
  }

  if (otpRecord.expiresAt < new Date()) {
    throw createHttpError("OTP has expired. Please request a new one.", 400);
  }

  const isOtpValid = await bcrypt.compare(otp, otpRecord.otpHash);

  if (!isOtpValid) {
    throw createHttpError("Invalid OTP.", 400);
  }

  await prisma.verificationOtp.update({
    where: { id: otpRecord.id },
    data: { verifiedAt: new Date() },
  });

  return {
    email,
    purpose,
    verified: true,
  };
}

async function sendBookingConfirmationEmail(payload) {
  const to = payload.to?.trim().toLowerCase();

  if (!to) {
    throw createHttpError("Recipient email is required.", 400);
  }

  if (!validateEmailAddress(to)) {
    throw createHttpError("Please provide a valid recipient email address.", 400);
  }

  const { subject, text } = buildBookingConfirmationTemplate(payload);
  const delivery = await sendEmail(to, subject, text);

  return {
    to,
    subject,
    delivery,
  };
}

async function sendPartnerApprovalEmail(payload) {
  const to = payload.to?.trim().toLowerCase();

  if (!to) {
    throw createHttpError("Recipient email is required.", 400);
  }

  if (!validateEmailAddress(to)) {
    throw createHttpError("Please provide a valid recipient email address.", 400);
  }

  const { subject, text } = buildPartnerApprovalTemplate(payload);
  const delivery = await sendEmail(to, subject, text);

  return {
    to,
    subject,
    delivery,
  };
}

module.exports = {
  sendTextEmail,
  sendOtpEmail,
  verifyOtp,
  sendBookingConfirmationEmail,
  sendPartnerApprovalEmail,
};
