const nodemailer = require("nodemailer");

const { env } = require("../config/env");
const { createHttpError } = require("./create-http-error");

let transporter;

function getProvider() {
  if (env.emailProvider) {
    return env.emailProvider.toLowerCase();
  }

  if (env.resendApiKey && env.emailFrom) {
    return "resend";
  }

  if (env.emailUser && env.emailPass) {
    return "gmail";
  }

  return "";
}

function validateGmailConfig() {
  if (!env.emailUser || !env.emailPass) {
    throw createHttpError("Gmail email service is not configured.", 500);
  }
}

function validateResendConfig() {
  if (!env.resendApiKey || !env.emailFrom) {
    throw createHttpError("Resend email service is not configured.", 500);
  }
}

function getTransporter() {
  if (!transporter) {
    validateGmailConfig();

    transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: env.emailUser,
        pass: env.emailPass,
      },
    });
  }

  return transporter;
}

async function sendWithResend(to, subject, text) {
  validateResendConfig();

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.emailFrom,
      to: [to],
      subject,
      text,
    }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const providerMessage =
      payload?.message ||
      payload?.error?.message ||
      "Resend could not process the email request.";

    throw createHttpError(providerMessage, 500);
  }

  return {
    messageId: payload.id,
    accepted: [to],
    rejected: [],
  };
}

async function sendWithGmail(to, subject, text) {
  const mailTransporter = getTransporter();

  const info = await mailTransporter.sendMail({
    from: env.emailUser,
    to,
    subject,
    text,
  });

  return {
    messageId: info.messageId,
    accepted: info.accepted,
    rejected: info.rejected,
  };
}

async function sendEmail(to, subject, text) {
  if (!to || !subject || !text) {
    throw createHttpError("To, subject, and text are required to send an email.", 400);
  }

  try {
    const provider = getProvider();

    console.log(provider,"provider");
    
    if (provider === "resend") {
      return await sendWithResend(to, subject, text);
    }



    if (provider === "gmail") {
      return await sendWithGmail(to, subject, text);
    }

    throw createHttpError(
      "Email service is not configured. Add Resend or Gmail credentials to continue.",
      500
    );
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }

    console.error("Failed to send email.", error);
    throw createHttpError("Unable to send email right now.", 500);
  }
}

module.exports = {
  sendEmail,
};
