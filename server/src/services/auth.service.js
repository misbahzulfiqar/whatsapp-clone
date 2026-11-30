const bcrypt = require("bcryptjs");
const User = require("../models/User");

function normalizePhone(phone) {
  if (!phone) return "";
  // Keep leading +, strip spaces/dashes; digits only otherwise
  const raw = String(phone).trim();
  const hasPlus = raw.startsWith("+");
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return hasPlus ? `+${digits}` : digits;
}

function normalizeEmail(email) {
  const value = (email || "").trim().toLowerCase();
  return value || undefined;
}

function publicUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    phone: user.phone || "",
    email: user.email || "",
    about: user.about,
    profileImage: user.profileImage,
    createdAt: user.createdAt,
  };
}

async function registerUser({ fullName, name, phone, email, password }) {
  const resolvedName = (fullName || name || "").trim();
  const resolvedPhone = normalizePhone(phone);
  const resolvedEmail = normalizeEmail(email);

  if (!resolvedName || !resolvedPhone || !password) {
    const error = new Error("fullName, phone and password are required");
    error.statusCode = 400;
    throw error;
  }

  if (resolvedPhone.replace(/\D/g, "").length < 8) {
    const error = new Error("Enter a valid phone number");
    error.statusCode = 400;
    throw error;
  }

  if (password.length < 6) {
    const error = new Error("Password must be at least 6 characters");
    error.statusCode = 400;
    throw error;
  }

  if (resolvedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedEmail)) {
    const error = new Error("Enter a valid email or leave it empty");
    error.statusCode = 400;
    throw error;
  }

  const existingPhone = await User.findOne({ phone: resolvedPhone });
  if (existingPhone) {
    const error = new Error("Phone number already registered");
    error.statusCode = 409;
    throw error;
  }

  if (resolvedEmail) {
    const existingEmail = await User.findOne({ email: resolvedEmail });
    if (existingEmail) {
      const error = new Error("Email already registered");
      error.statusCode = 409;
      throw error;
    }
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const payload = {
    fullName: resolvedName,
    phone: resolvedPhone,
    password: hashedPassword,
  };
  if (resolvedEmail) payload.email = resolvedEmail;

  const user = await User.create(payload);
  return publicUser(user);
}

async function loginUser({ phone, email, identifier, password }) {
  const rawId = (identifier || phone || email || "").trim();
  const resolvedPassword = password || "";

  if (!rawId || !resolvedPassword) {
    const error = new Error("Phone/email and password are required");
    error.statusCode = 400;
    throw error;
  }

  const looksLikeEmail = rawId.includes("@");
  const query = looksLikeEmail
    ? { email: rawId.toLowerCase() }
    : { phone: normalizePhone(rawId) };

  const user = await User.findOne(query).select("+password");

  if (!user) {
    const error = new Error("Invalid phone/email or password");
    error.statusCode = 401;
    throw error;
  }

  const isMatch = await bcrypt.compare(resolvedPassword, user.password);
  if (!isMatch) {
    const error = new Error("Invalid phone/email or password");
    error.statusCode = 401;
    throw error;
  }

  return publicUser(user);
}

async function logoutUser() {
  return true;
}

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  normalizePhone,
  publicUser,
};
