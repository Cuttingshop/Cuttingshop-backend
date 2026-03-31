const path = require("path");
const dotenv = require("dotenv");
const { URL } = require("url");

dotenv.config({
  path: path.resolve(process.cwd(), ".env"),
  quiet: true,
});

function parseDatabaseUrl(databaseUrl) {
  if (!databaseUrl) {
    return null;
  }

  try {
    return new URL(databaseUrl);
  } catch (error) {
    return null;
  }
}

const parsedDatabaseUrl = parseDatabaseUrl(process.env.DATABASE_URL);
const dbName =
  process.env.DB_NAME ||
  parsedDatabaseUrl?.pathname?.replace(/^\//, "") ||
  "";
const dbUser =
  process.env.DB_USER ||
  (parsedDatabaseUrl ? decodeURIComponent(parsedDatabaseUrl.username) : "");
const dbPassword =
  process.env.DB_PASSWORD ||
  (parsedDatabaseUrl ? decodeURIComponent(parsedDatabaseUrl.password) : "");
const dbHost = process.env.DB_HOST || parsedDatabaseUrl?.hostname || "localhost";
const dbPort = Number(process.env.DB_PORT || parsedDatabaseUrl?.port) || 5432;
const hasDatabaseConfig = Boolean(process.env.DATABASE_URL || (dbHost && dbPort && dbName && dbUser));

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || "*",
  databaseUrl: process.env.DATABASE_URL || "",
  dbHost,
  dbPort,
  dbName,
  dbUser,
  dbPassword,
  dbSsl: process.env.DB_SSL === "true",
  hasDatabaseConfig,
  jwtSecret: process.env.JWT_SECRET || "development-secret",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  emailProvider: process.env.EMAIL_PROVIDER || "",
  emailFrom: process.env.EMAIL_FROM || "",
  resendApiKey: process.env.RESEND_API_KEY || "",
  emailUser: process.env.EMAIL_USER || "",
  emailPass: process.env.EMAIL_PASS || "",
  otpExpiresInMinutes: Number(process.env.OTP_EXPIRES_IN_MINUTES) || 10,
  slotLockMinutes: Number(process.env.SLOT_LOCK_MINUTES) || 5,
  adminName: process.env.ADMIN_NAME || "CuttingShop Admin",
  adminEmail: process.env.ADMIN_EMAIL || "admin@cuts.com",
  adminPassword: process.env.ADMIN_PASSWORD || "admin@cuts.com",
};

module.exports = { env };
