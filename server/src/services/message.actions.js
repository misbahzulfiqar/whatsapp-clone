const Message = require("../models/Message");
const Conversation = require("../models/Conversation");
const User = require("../models/User");

async function buildReplyTo(replyToMessageId) {
  if (!replyToMessageId) return null;

  const original = await Message.findOne({ messageId: replyToMessageId }).lean();
  if (!original || original.deletedForEveryone) return null;

  let senderName = "";
  if (original.senderUserId) {
    const sender = await User.findById(original.senderUserId)
      .select("fullName")
      .lean();
    senderName = sender?.fullName || "";
  }

  return {
    messageId: original.messageId,
    text: original.text,
    senderName,
    senderUserId: original.senderUserId || null,
  };
}

async function editOwnedMessage(userId, messageId, text) {
  const trimmed = (text || "").trim();
  if (!messageId || !trimmed) {
    const error = new Error("messageId and text are required");
    error.statusCode = 400;
    throw error;
  }

  const message = await Message.findOne({ messageId });
  if (!message) {
    const error = new Error("Message not found");
    error.statusCode = 404;
    throw error;
  }

  if (String(message.senderUserId) !== String(userId)) {
    const error = new Error("Only the sender can edit this message");
    error.statusCode = 403;
    throw error;
  }

  if (message.deletedForEveryone) {
    const error = new Error("Cannot edit a deleted message");
    error.statusCode = 400;
    throw error;
  }

  message.text = trimmed;
  message.edited = true;
  await message.save();

  return message;
}

async function deleteMessageForUser(userId, messageId, scope) {
  if (!messageId || !["me", "everyone"].includes(scope)) {
    const error = new Error('scope must be "me" or "everyone"');
    error.statusCode = 400;
    throw error;
  }

  const message = await Message.findOne({ messageId });
  if (!message) {
    const error = new Error("Message not found");
    error.statusCode = 404;
    throw error;
  }

  if (scope === "me") {
    await Message.updateOne(
      { messageId },
      { $addToSet: { deletedFor: userId } }
    );
    const updated = await Message.findOne({ messageId });
    return { message: updated, scope: "me" };
  }

  // everyone — only sender
  if (String(message.senderUserId) !== String(userId)) {
    const error = new Error("Only the sender can delete for everyone");
    error.statusCode = 403;
    throw error;
  }

  message.deletedForEveryone = true;
  message.edited = false;
  await message.save();

  if (message.conversationId) {
    const conversation = await Conversation.findById(message.conversationId);
    if (
      conversation &&
      conversation.lastMessage &&
      String(conversation.lastMessage) === String(message._id)
    ) {
      await Conversation.findByIdAndUpdate(conversation._id, {
        $set: {
          lastMessageText: "This message was deleted",
        },
      });
    }
  }

  return { message, scope: "everyone" };
}

function attachmentPreviewText(attachment) {
  if (!attachment?.type) return "";
  if (attachment.type === "image") return "📷 Image";
  if (attachment.type === "video") return "🎥 Video";
  if (attachment.type === "voice") return "🎤 Voice message";
  return `📄 ${attachment.fileName || "Document"}`;
}

function normalizeAttachment(attachment) {
  if (!attachment?.url || !attachment?.type) return null;

  const duration = Number(attachment.duration);

  return {
    type: attachment.type,
    url: attachment.url,
    fileName: attachment.fileName || "",
    mimeType: attachment.mimeType || "",
    size: attachment.size || 0,
    duration: Number.isFinite(duration) && duration > 0 ? Math.round(duration) : 0,
  };
}

function toPublicMessage(message, senderName = "") {
  return {
    messageId: message.messageId,
    tempId: message.tempId,
    conversationId: message.conversationId,
    senderUserId: message.senderUserId,
    receiverUserId: message.receiverUserId,
    senderId: message.senderSocketId,
    receiverId: message.receiverSocketId,
    senderName,
    text: message.deletedForEveryone
      ? "This message was deleted"
      : message.text,
    attachment: message.deletedForEveryone
      ? null
      : normalizeAttachment(message.attachment),
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
    status: message.status,
    replyTo: message.replyTo || null,
    edited: Boolean(message.edited),
    deletedForEveryone: Boolean(message.deletedForEveryone),
    deletedFor: (message.deletedFor || []).map((id) => String(id)),
    deliveredTo: (message.deliveredTo || []).map((id) => String(id)),
    readBy: (message.readBy || []).map((id) => String(id)),
  };
}

module.exports = {
  buildReplyTo,
  editOwnedMessage,
  deleteMessageForUser,
  toPublicMessage,
  normalizeAttachment,
  attachmentPreviewText,
};
