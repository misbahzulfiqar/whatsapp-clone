const jwt = require("jsonwebtoken");
const authService = require("../services/auth.service");
const env = require("../config/env");

function signToken(userId) {
  return jwt.sign({ userId }, env.jwtSecret, {
    expiresIn: "7d",
  });
}

function setAuthCookie(res, token) {
  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.nodeEnv === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

async function register(req, res, next) {
  try {
    const user = await authService.registerUser(req.body);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const user = await authService.loginUser(req.body);
    const token = signToken(user.id);

    setAuthCookie(res, token);

    res.json({
      success: true,
      message: "Login successful",
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

async function logout(req, res, next) {
  try {
    await authService.logoutUser();

    res.clearCookie("token", {
      httpOnly: true,
      sameSite: "lax",
      secure: env.nodeEnv === "production",
    });

    res.json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    next(error);
  }
}

async function refresh(req, res, next) {
  try {
    res.status(501).json({
      success: false,
      message: "Refresh endpoint not implemented yet",
    });
  } catch (error) {
    next(error);
  }
}

async function forgotPassword(req, res, next) {
  try {
    res.status(501).json({
      success: false,
      message: "Forgot password endpoint not implemented yet",
    });
  } catch (error) {
    next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    res.status(501).json({
      success: false,
      message: "Reset password endpoint not implemented yet",
    });
  } catch (error) {
    next(error);
  }
}

async function me(req, res, next) {
  try {
    res.json({
      success: true,
      data: req.user,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  logout,
  refresh,
  forgotPassword,
  resetPassword,
  me,
};