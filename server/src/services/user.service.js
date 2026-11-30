const User = require("../models/User");

async function getBlockedUsers(userId) {
  const user = await User.findById(userId)
    .populate("blockedUsers", "fullName email profileImage")
    .lean();

  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  return (user.blockedUsers || []).map((blocked) => ({
    id: blocked._id,
    fullName: blocked.fullName,
    email: blocked.email,
    profileImage: blocked.profileImage,
  }));
}

async function blockUser(userId, targetUserId) {
  if (String(userId) === String(targetUserId)) {
    const error = new Error("Cannot block yourself");
    error.statusCode = 400;
    throw error;
  }

  const target = await User.findById(targetUserId).select("_id");
  if (!target) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  await User.findByIdAndUpdate(userId, {
    $addToSet: { blockedUsers: targetUserId },
  });

  return getBlockedUsers(userId);
}

async function unblockUser(userId, targetUserId) {
  await User.findByIdAndUpdate(userId, {
    $pull: { blockedUsers: targetUserId },
  });

  return getBlockedUsers(userId);
}

async function isBlockedEitherWay(userAId, userBId) {
  const [userA, userB] = await Promise.all([
    User.findById(userAId).select("blockedUsers").lean(),
    User.findById(userBId).select("blockedUsers").lean(),
  ]);

  if (!userA || !userB) return false;

  const aBlockedB = (userA.blockedUsers || []).some(
    (id) => String(id) === String(userBId)
  );
  const bBlockedA = (userB.blockedUsers || []).some(
    (id) => String(id) === String(userAId)
  );

  return aBlockedB || bBlockedA;
}

async function hasBlocked(blockerId, targetId) {
  const user = await User.findById(blockerId).select("blockedUsers").lean();
  if (!user) return false;

  return (user.blockedUsers || []).some(
    (id) => String(id) === String(targetId)
  );
}

module.exports = {
  getBlockedUsers,
  blockUser,
  unblockUser,
  isBlockedEitherWay,
  hasBlocked,
};
