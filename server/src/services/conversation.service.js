const Conversation = require("../models/Conversation");
const User = require("../models/User");
const { isBlockedEitherWay } = require("./user.service");

function assertGroupAdmin(conversation, userId) {
  const isAdmin = (conversation.admins || []).some(
    (id) => String(id) === String(userId)
  );

  if (!isAdmin) {
    const error = new Error("Only group admins can perform this action");
    error.statusCode = 403;
    throw error;
  }
}

function mapLastPreview(last, userId) {
  if (!last || typeof last !== "object" || !Object.prototype.hasOwnProperty.call(last, "senderUserId")) {
    return null;
  }

  const attachment = last.attachment || null;
  const duration = Number(attachment?.duration);

  return {
    text: last.deletedForEveryone ? "" : last.text || "",
    type: attachment?.type || "",
    duration: Number.isFinite(duration) && duration > 0 ? Math.round(duration) : 0,
    url: attachment?.type === "voice" ? attachment.url || "" : "",
    status: last.status || "sent",
    fromMe: String(last.senderUserId || "") === String(userId),
    deleted: Boolean(last.deletedForEveryone),
  };
}

function mapConversationListItem(conversation, userId) {
  const otherUser = conversation.participants.find(
    (participant) => String(participant._id) !== String(userId)
  );

  const unreadCounts = conversation.unreadCounts || {};
  const admins = (conversation.admins || []).map((id) => String(id));
  const userKey = String(userId);

  const pinned = (conversation.pinnedBy || []).some(
    (id) => String(id) === userKey
  );
  const muted = (conversation.mutedBy || []).some(
    (id) => String(id) === userKey
  );
  const archived = (conversation.archivedBy || []).some(
    (id) => String(id) === userKey
  );

  return {
    id: conversation._id,
    type: conversation.type,
    groupName: conversation.groupName || "",
    participant: otherUser
      ? {
          id: otherUser._id,
          fullName: otherUser.fullName,
          email: otherUser.email || "",
          phone: otherUser.phone || "",
          profileImage: otherUser.profileImage,
        }
      : null,
    participants: conversation.participants.map((participant) => ({
      id: participant._id,
      fullName: participant.fullName,
      email: participant.email || "",
      phone: participant.phone || "",
    })),
    lastMessageText: conversation.lastMessageText || "",
    lastMessage: mapLastPreview(conversation.lastMessage, userId),
    lastActivity: conversation.lastActivity,
    unreadCount: unreadCounts[userKey] || 0,
    createdBy: conversation.createdBy,
    admins,
    isAdmin: admins.some((id) => id === userKey),
    pinned,
    muted,
    archived,
  };
}

async function listConversations(userId) {
  const conversations = await Conversation.find({
    participants: userId,
  })
    .populate("participants", "fullName email phone profileImage")
    .populate("lastMessage", "text attachment status senderUserId deletedForEveryone")
    .sort({ lastActivity: -1 })
    .lean();

  return conversations
    .map((conversation) => mapConversationListItem(conversation, userId))
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.lastActivity) - new Date(a.lastActivity);
    });
}

async function findOrCreatePrivateConversation(userId, otherUserId) {
  if (String(userId) === String(otherUserId)) {
    const error = new Error("Cannot create conversation with yourself");
    error.statusCode = 400;
    throw error;
  }

  const otherUser = await User.findById(otherUserId);
  if (!otherUser) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  const blocked = await isBlockedEitherWay(userId, otherUserId);
  if (blocked) {
    const error = new Error("Cannot message this user (blocked)");
    error.statusCode = 403;
    throw error;
  }

  let conversation = await Conversation.findOne({
    type: "private",
    participants: { $all: [userId, otherUserId], $size: 2 },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      type: "private",
      participants: [userId, otherUserId],
      createdBy: userId,
      lastMessageText: "",
      lastActivity: new Date(),
      unreadCounts: {},
    });
  }

  return conversation;
}

async function createPrivateConversation(userId, otherUserId) {
  const conversation = await findOrCreatePrivateConversation(
    userId,
    otherUserId
  );

  const lists = await listConversations(userId);
  return lists.find((item) => String(item.id) === String(conversation._id));
}

async function createGroupConversation(userId, { groupName, memberIds = [] }) {
  const name = (groupName || "").trim();

  if (!name) {
    const error = new Error("groupName is required");
    error.statusCode = 400;
    throw error;
  }

  const uniqueMemberIds = [
    ...new Set(
      memberIds
        .map((id) => String(id))
        .filter((id) => id && id !== String(userId))
    ),
  ];

  if (uniqueMemberIds.length === 0) {
    const error = new Error("Select at least one member");
    error.statusCode = 400;
    throw error;
  }

  const members = await User.find({ _id: { $in: uniqueMemberIds } }).select(
    "_id"
  );

  if (members.length !== uniqueMemberIds.length) {
    const error = new Error("One or more members not found");
    error.statusCode = 404;
    throw error;
  }

  const participants = [userId, ...uniqueMemberIds];

  const conversation = await Conversation.create({
    type: "group",
    groupName: name,
    participants,
    admins: [userId],
    createdBy: userId,
    lastMessageText: "",
    lastActivity: new Date(),
    unreadCounts: {},
  });

  const lists = await listConversations(userId);
  return lists.find((item) => String(item.id) === String(conversation._id));
}

async function resetUnreadCount(conversationId, userId) {
  await Conversation.findByIdAndUpdate(conversationId, {
    $set: {
      [`unreadCounts.${String(userId)}`]: 0,
    },
  });
}

async function getGroupDetails(groupId, userId) {
  const conversation = await Conversation.findById(groupId)
    .populate("participants", "fullName email phone profileImage")
    .populate("createdBy", "fullName email")
    .populate("admins", "fullName email");

  if (!conversation || conversation.type !== "group") {
    const error = new Error("Group not found");
    error.statusCode = 404;
    throw error;
  }

  const isParticipant = conversation.participants.some(
    (participant) => String(participant._id) === String(userId)
  );

  if (!isParticipant) {
    const error = new Error("Not a group member");
    error.statusCode = 403;
    throw error;
  }

  const adminIds = new Set(
    (conversation.admins || []).map((admin) => String(admin._id || admin))
  );
  const createdById = String(conversation.createdBy?._id || conversation.createdBy);

  return {
    id: conversation._id,
    groupName: conversation.groupName,
    createdBy: conversation.createdBy
      ? {
          id: conversation.createdBy._id,
          fullName: conversation.createdBy.fullName,
          email: conversation.createdBy.email,
        }
      : null,
    admins: (conversation.admins || []).map((admin) => ({
      id: admin._id,
      fullName: admin.fullName,
      email: admin.email,
    })),
    members: conversation.participants.map((member) => ({
      id: member._id,
      fullName: member.fullName,
      email: member.email,
      isCreator: String(member._id) === createdById,
      isAdmin: adminIds.has(String(member._id)),
    })),
    isAdmin: adminIds.has(String(userId)),
  };
}

async function addGroupMember(groupId, adminUserId, memberUserId) {
  if (!memberUserId) {
    const error = new Error("userId is required");
    error.statusCode = 400;
    throw error;
  }

  const conversation = await Conversation.findById(groupId);

  if (!conversation || conversation.type !== "group") {
    const error = new Error("Group not found");
    error.statusCode = 404;
    throw error;
  }

  assertGroupAdmin(conversation, adminUserId);

  const alreadyMember = conversation.participants.some(
    (id) => String(id) === String(memberUserId)
  );

  if (alreadyMember) {
    const error = new Error("User is already a member");
    error.statusCode = 400;
    throw error;
  }

  const user = await User.findById(memberUserId);
  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  conversation.participants.push(memberUserId);
  await conversation.save();

  return getGroupDetails(groupId, adminUserId);
}

async function removeGroupMember(groupId, adminUserId, memberUserId) {
  const conversation = await Conversation.findById(groupId);

  if (!conversation || conversation.type !== "group") {
    const error = new Error("Group not found");
    error.statusCode = 404;
    throw error;
  }

  assertGroupAdmin(conversation, adminUserId);

  if (String(conversation.createdBy) === String(memberUserId)) {
    const error = new Error("Cannot remove the group creator");
    error.statusCode = 400;
    throw error;
  }

  conversation.participants = conversation.participants.filter(
    (id) => String(id) !== String(memberUserId)
  );
  conversation.admins = (conversation.admins || []).filter(
    (id) => String(id) !== String(memberUserId)
  );

  await conversation.save();

  return getGroupDetails(groupId, adminUserId);
}

async function promoteGroupAdmin(groupId, adminUserId, memberUserId) {
  if (!memberUserId) {
    const error = new Error("userId is required");
    error.statusCode = 400;
    throw error;
  }

  const conversation = await Conversation.findById(groupId);

  if (!conversation || conversation.type !== "group") {
    const error = new Error("Group not found");
    error.statusCode = 404;
    throw error;
  }

  assertGroupAdmin(conversation, adminUserId);

  const isMember = conversation.participants.some(
    (id) => String(id) === String(memberUserId)
  );

  if (!isMember) {
    const error = new Error("User is not a group member");
    error.statusCode = 400;
    throw error;
  }

  const alreadyAdmin = (conversation.admins || []).some(
    (id) => String(id) === String(memberUserId)
  );

  if (!alreadyAdmin) {
    conversation.admins.push(memberUserId);
    await conversation.save();
  }

  return getGroupDetails(groupId, adminUserId);
}

async function demoteGroupAdmin(groupId, adminUserId, memberUserId) {
  if (!memberUserId) {
    const error = new Error("userId is required");
    error.statusCode = 400;
    throw error;
  }

  const conversation = await Conversation.findById(groupId);

  if (!conversation || conversation.type !== "group") {
    const error = new Error("Group not found");
    error.statusCode = 404;
    throw error;
  }

  assertGroupAdmin(conversation, adminUserId);

  if (String(conversation.createdBy) === String(memberUserId)) {
    const error = new Error("Cannot demote the group creator");
    error.statusCode = 400;
    throw error;
  }

  conversation.admins = (conversation.admins || []).filter(
    (id) => String(id) !== String(memberUserId)
  );

  await conversation.save();

  return getGroupDetails(groupId, adminUserId);
}

async function searchConversations(userId, q) {
  const query = (q || "").trim();
  if (!query) return [];

  const conversations = await Conversation.find({
    participants: userId,
  })
    .populate("participants", "fullName email phone profileImage")
    .populate("lastMessage", "text attachment status senderUserId deletedForEveryone")
    .sort({ lastActivity: -1 })
    .limit(100)
    .lean();

  const lower = query.toLowerCase();

  const matched = conversations.filter((conversation) => {
    if (conversation.type === "group") {
      return (
        (conversation.groupName || "").toLowerCase().includes(lower) ||
        (conversation.lastMessageText || "").toLowerCase().includes(lower)
      );
    }

    const otherUser = conversation.participants.find(
      (participant) => String(participant._id) !== String(userId)
    );

    return (
      (otherUser?.fullName || "").toLowerCase().includes(lower) ||
      (otherUser?.email || "").toLowerCase().includes(lower) ||
      (conversation.lastMessageText || "").toLowerCase().includes(lower)
    );
  });

  return matched
    .slice(0, 20)
    .map((conversation) => mapConversationListItem(conversation, userId));
}

async function updateConversationSettings(conversationId, userId, settings = {}) {
  const conversation = await Conversation.findById(conversationId);

  if (!conversation) {
    const error = new Error("Conversation not found");
    error.statusCode = 404;
    throw error;
  }

  const isParticipant = conversation.participants.some(
    (id) => String(id) === String(userId)
  );

  if (!isParticipant) {
    const error = new Error("Not a conversation participant");
    error.statusCode = 403;
    throw error;
  }

  const hasSetting =
    typeof settings.pinned === "boolean" ||
    typeof settings.muted === "boolean" ||
    typeof settings.archived === "boolean";

  if (!hasSetting) {
    const error = new Error("Provide pinned, muted, and/or archived");
    error.statusCode = 400;
    throw error;
  }

  if (typeof settings.pinned === "boolean") {
    await Conversation.findByIdAndUpdate(conversationId, {
      [settings.pinned ? "$addToSet" : "$pull"]: { pinnedBy: userId },
    });
  }

  if (typeof settings.muted === "boolean") {
    await Conversation.findByIdAndUpdate(conversationId, {
      [settings.muted ? "$addToSet" : "$pull"]: { mutedBy: userId },
    });
  }

  if (typeof settings.archived === "boolean") {
    await Conversation.findByIdAndUpdate(conversationId, {
      [settings.archived ? "$addToSet" : "$pull"]: { archivedBy: userId },
    });
  }

  const updated = await Conversation.findById(conversationId)
    .populate("participants", "fullName email phone profileImage")
    .lean();

  return mapConversationListItem(updated, userId);
}

async function isConversationMutedForUser(conversationId, userId) {
  const conversation = await Conversation.findById(conversationId)
    .select("mutedBy")
    .lean();

  if (!conversation) return false;

  return (conversation.mutedBy || []).some(
    (id) => String(id) === String(userId)
  );
}

module.exports = {
  listConversations,
  createPrivateConversation,
  findOrCreatePrivateConversation,
  createGroupConversation,
  resetUnreadCount,
  getGroupDetails,
  addGroupMember,
  removeGroupMember,
  promoteGroupAdmin,
  demoteGroupAdmin,
  searchConversations,
  updateConversationSettings,
  isConversationMutedForUser,
};
