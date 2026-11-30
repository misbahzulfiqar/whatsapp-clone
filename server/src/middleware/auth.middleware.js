const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");

async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.userId);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication",
      });
    }

    req.user = {
      id: user._id,
      fullName: user.fullName,
      email: user.email || "",
      phone: user.phone || "",
      about: user.about,
      profileImage: user.profileImage,
      createdAt: user.createdAt,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
}

module.exports = {
  requireAuth,
};