const jwt = require("jsonwebtoken");

const { env } = require("../config/env");

function generateToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );
}

module.exports = {
  generateToken,
};
