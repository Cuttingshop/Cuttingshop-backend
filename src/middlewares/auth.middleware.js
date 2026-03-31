const jwt = require("jsonwebtoken");

const { env } = require("../config/env");
const { createHttpError } = require("../utils/create-http-error");

function requireAuth(req, res, next) {
  try {
    const authorization = req.headers.authorization || "";
    const [scheme, token] = authorization.split(" ");

    if (scheme !== "Bearer" || !token) {
      throw createHttpError("Authentication is required.", 401);
    }

    const decoded = jwt.verify(token, env.jwtSecret);

    req.user = {
      id: Number(decoded.sub),
      email: decoded.email || null,
      role: decoded.role || "user",
    };

    next();
  } catch (error) {
    next(error.statusCode ? error : createHttpError("Invalid or expired token.", 401));
  }
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, (error) => {
    if (error) {
      next(error);
      return;
    }

    if (req.user?.role !== "admin") {
      next(createHttpError("Admin access is required.", 403));
      return;
    }

    next();
  });
}

module.exports = {
  requireAuth,
  requireAdmin,
};
