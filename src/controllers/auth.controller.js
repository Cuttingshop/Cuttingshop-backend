const authService = require("../services/auth.service");

async function signup(req, res, next) {
  try {
    const result = await authService.signup(req.body);

    res.status(201).json({
      success: true,
      message: "User registered successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);

    res.status(200).json({
      success: true,
      message: "Login successful.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function requestPasswordReset(req, res, next) {
  try {
    const result = await authService.requestPasswordReset(req.body);

    res.status(200).json({
      success: true,
      message: "Password reset OTP sent successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const result = await authService.resetPassword(req.body);

    res.status(200).json({
      success: true,
      message: "Password reset successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  signup,
  login,
  requestPasswordReset,
  resetPassword,
};
