const bcrypt = require("bcrypt");

const { pool } = require("../config/postgres");
const { createHttpError } = require("../utils/create-http-error");
const { generateToken } = require("../utils/generate-token");
const emailService = require("./email.service");

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePhone(phone) {
  return /^[0-9]{10}$/.test(phone);
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.created_at || user.createdAt,
  };
}

async function ensureAuthColumns() {
  if (!pool) {
    throw createHttpError("Database connection is not configured.", 500);
  }

  await pool.query(`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS password VARCHAR(255)
  `);
}

async function signup(payload) {
  await ensureAuthColumns();

  const name = payload.name?.trim();
  const email = payload.email?.trim().toLowerCase();
  const phone = payload.phone?.trim();
  const password = payload.password?.trim();
  const role = payload.role?.trim() || "user";

  if (!name || !phone || !password) {
    throw createHttpError("Name, phone, and password are required.", 400);
  }

  if (email && !validateEmail(email)) {
    throw createHttpError("Please provide a valid email address.", 400);
  }

  if (!validatePhone(phone)) {
    throw createHttpError("Please provide a valid 10-digit phone number.", 400);
  }

  if (password.length < 6) {
    throw createHttpError("Password must be at least 6 characters long.", 400);
  }

  const existingUserResult = await pool.query(
    `
      SELECT id, email, phone
      FROM users
      WHERE email = $1 OR phone = $2
      LIMIT 1
    `,
    [email || null, phone]
  );

  if (existingUserResult.rows[0]) {
    throw createHttpError("User already exists with this email or phone.", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const userResult = await pool.query(
    `
      INSERT INTO users (name, email, phone, role, password)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, name, email, phone, role, created_at
    `,
    [name, email || null, phone, role, hashedPassword]
  );

  const user = userResult.rows[0];
  let verification = null;
  let verificationError = null;

  if (email) {
    try {
      verification = await emailService.sendOtpEmail({
        to: email,
        purpose: "signup",
      });
    } catch (error) {
      verificationError = error.message;
    }
  }

  return {
    token: generateToken(user),
    user: sanitizeUser(user),
    verification,
    verificationError,
  };
}

async function login(payload) {
  await ensureAuthColumns();

  const email = payload.email?.trim().toLowerCase();
  const phone = payload.phone?.trim();
  const password = payload.password?.trim();

  if ((!email && !phone) || !password) {
    throw createHttpError("Email or phone, and password are required.", 400);
  }

  const userResult = await pool.query(
    `
      SELECT id, name, email, phone, role, password, created_at
      FROM users
      WHERE email = $1 OR phone = $2
      LIMIT 1
    `,
    [email || null, phone || null]
  );

  const user = userResult.rows[0];

  if (!user) {
    throw createHttpError("Invalid email or password.", 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw createHttpError("Invalid email or password.", 401);
  }

  return {
    token: generateToken(user),
    user: sanitizeUser(user),
  };
}

async function requestPasswordReset(payload) {
  await ensureAuthColumns();

  const email = payload.email?.trim().toLowerCase();

  if (!email) {
    throw createHttpError("Email is required.", 400);
  }

  if (!validateEmail(email)) {
    throw createHttpError("Please provide a valid email address.", 400);
  }

  const userResult = await pool.query(
    `
      SELECT id, email
      FROM users
      WHERE email = $1
      LIMIT 1
    `,
    [email]
  );

  const user = userResult.rows[0];

  if (!user) {
    throw createHttpError("No user found with this email address.", 404);
  }

  const otpDelivery = await emailService.sendOtpEmail({
    to: email,
    purpose: "password-reset",
  });

  return {
    email,
    otpDelivery,
  };
}

async function resetPassword(payload) {
  await ensureAuthColumns();

  const email = payload.email?.trim().toLowerCase();
  const otp = payload.otp?.trim();
  const newPassword = payload.newPassword?.trim();

  if (!email || !otp || !newPassword) {
    throw createHttpError("Email, OTP, and new password are required.", 400);
  }

  if (!validateEmail(email)) {
    throw createHttpError("Please provide a valid email address.", 400);
  }

  if (newPassword.length < 6) {
    throw createHttpError("Password must be at least 6 characters long.", 400);
  }

  const userResult = await pool.query(
    `
      SELECT id, name, email, phone, role, created_at
      FROM users
      WHERE email = $1
      LIMIT 1
    `,
    [email]
  );

  const user = userResult.rows[0];

  if (!user) {
    throw createHttpError("No user found with this email address.", 404);
  }

  await emailService.verifyOtp({
    email,
    otp,
    purpose: "password-reset",
  });

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await pool.query(
    `
      UPDATE users
      SET password = $1
      WHERE id = $2
    `,
    [hashedPassword, user.id]
  );

  return {
    token: generateToken(user),
    user: sanitizeUser(user),
  };
}

module.exports = {
  signup,
  login,
  requestPasswordReset,
  resetPassword,
};
