const User = require("../models/User");
const userService = require("../services/user.service");
const { publicUser } = require("../services/auth.service");

function isStoredImage(url) {
  if (url.startsWith("/uploads/image/")) return true;

  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

async function getProfile(req, res, next) {
  try {
    res.status(501).json({
      success: false,
      message: "Get profile endpoint not implemented yet",
    });
  } catch (error) {
    next(error);
  }
}

async function updateProfile(req, res, next) {
  try {
    const updates = {};

    if (typeof req.body.fullName === "string") {
      const fullName = req.body.fullName.trim();
      if (!fullName || fullName.length > 25) {
        return res.status(400).json({
          success: false,
          message: "Name must be 1–25 characters",
        });
      }
      updates.fullName = fullName;
    }

    if (typeof req.body.about === "string") {
      const about = req.body.about.slice(0, 139);
      updates.about = about;
    }

    if (typeof req.body.profileImage === "string") {
      const profileImage = req.body.profileImage.trim();
      if (profileImage && !isStoredImage(profileImage)) {
        return res.status(400).json({
          success: false,
          message: "Profile photo must be an uploaded image",
        });
      }
      updates.profileImage = profileImage;
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({
        success: false,
        message: "Nothing to update",
      });
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
    });

    res.json({
      success: true,
      data: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function searchUsers(req, res, next) {
  try {
    const q = (req.query.q || "").trim();

    if (!q) {
      return res.json({ success: true, data: [] });
    }

    const me = await User.findById(req.user.id).select("blockedUsers").lean();
    const blockedIds = (me?.blockedUsers || []).map((id) => String(id));
    const safe = escapeRegex(q);
    const emailExact = q.toLowerCase();

    const phoneDigits = q.replace(/\D/g, "");

    const users = await User.find({
      _id: {
        $ne: req.user.id,
        $nin: blockedIds,
      },
      $or: [
        { fullName: { $regex: safe, $options: "i" } },
        { email: { $regex: safe, $options: "i" } },
        { email: emailExact },
        { phone: { $regex: safe, $options: "i" } },
        ...(phoneDigits
          ? [{ phone: { $regex: escapeRegex(phoneDigits), $options: "i" } }]
          : []),
      ],
      blockedUsers: { $nin: [req.user.id] },
    })
      .select("fullName email phone profileImage")
      .limit(20)
      .lean();

    res.json({
      success: true,
      data: users.map((user) => ({
        id: user._id,
        fullName: user.fullName,
        email: user.email || "",
        phone: user.phone || "",
        profileImage: user.profileImage,
      })),
    });
  } catch (error) {
    next(error);
  }
}

async function getUserById(req, res, next) {
  try {
    const user = await User.findById(req.params.id)
      .select("fullName email phone profileImage about")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const blocked = await userService.hasBlocked(req.user.id, user._id);

    res.json({
      success: true,
      data: {
        id: user._id,
        fullName: user.fullName,
        email: user.email || "",
        phone: user.phone || "",
        profileImage: user.profileImage,
        about: user.about,
        isBlocked: blocked,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getBlockedUsers(req, res, next) {
  try {
    const data = await userService.getBlockedUsers(req.user.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function blockUser(req, res, next) {
  try {
    const data = await userService.blockUser(req.user.id, req.params.id);
    res.json({
      success: true,
      message: "User blocked",
      data,
    });
  } catch (error) {
    next(error);
  }
}

async function unblockUser(req, res, next) {
  try {
    const data = await userService.unblockUser(req.user.id, req.params.id);
    res.json({
      success: true,
      message: "User unblocked",
      data,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  searchUsers,
  getUserById,
  getBlockedUsers,
  blockUser,
  unblockUser,
};
