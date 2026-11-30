const crypto = require("crypto");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const {
  buildReplyTo,
  editOwnedMessage,
  deleteMessageForUser,
  toPublicMessage,
  normalizeAttachment,
  attachmentPreviewText,
} = require("../services/message.actions");
const { emitToUser } = require("./auth.socket");
const { isConversationOpenForUser } = require("./openConversation.tracker");
const { isConversationMutedForUser } = require("../services/conversation.service");

function getOtherMemberIds(conversation, senderUserId) {
  return (conversation.participants || [])
    .map((id) => String(id))
    .filter((id) => id !== String(senderUserId));
}

function computeGroupStatus(message, otherMemberIds) {
  if (otherMemberIds.length === 0) {
    return "sent";
  }

  const deliveredTo = (message.deliveredTo || []).map((id) => String(id));
  const readBy = (message.readBy || []).map((id) => String(id));

  const allDelivered = otherMemberIds.every((id) => deliveredTo.includes(id));
  const allRead = otherMemberIds.every((id) => readBy.includes(id));

  if (allRead) return "read";
  if (allDelivered) return "delivered";
  return "sent";
}

function toReceiptPayload(message, otherMemberIds) {
  return {
    messageId: message.messageId,
    status: message.status,
    deliveredTo: (message.deliveredTo || []).map((id) => String(id)),
    readBy: (message.readBy || []).map((id) => String(id)),
    expectedCount: otherMemberIds.length,
  };
}

async function joinUserGroupRooms(socket) {
  const userId = socket.data.user.id;

  const groups = await Conversation.find({
    type: "group",
    participants: userId,
  }).select("_id");

  groups.forEach((group) => {
    socket.join(String(group._id));
  });

  console.log(
    `${socket.data.user.fullName} auto-joined ${groups.length} group rooms`
  );
}

function registerGroupSocketHandlers(io, socket) {
  const user = socket.data.user;

  joinUserGroupRooms(socket).catch((error) => {
    console.error("Failed to join group rooms:", error);
  });

  socket.on("join_group", async ({ roomId }) => {
    if (!roomId) return;

    const room = String(roomId);

    const conversation = await Conversation.findOne({
      _id: room,
      type: "group",
      participants: user.id,
    });

    if (!conversation) {
      socket.emit("group_error", { message: "Not a group member" });
      return;
    }

    socket.join(room);

    socket.emit("joined_group", {
      roomId: room,
      message: `Joined room ${room}`,
    });
  });

  socket.on("leave_group", ({ roomId }) => {
    if (!roomId) return;
    socket.leave(String(roomId));
  });

  socket.on(
    "group_message",
    async ({ roomId, text, tempId, replyToMessageId, attachment }, ack) => {
      try {
        const trimmed = (text || "").trim();
        const normalizedAttachment = normalizeAttachment(attachment);

        if (!roomId || (!trimmed && !normalizedAttachment)) {
          if (typeof ack === "function") {
            ack({ success: false, message: "Invalid payload" });
          }
          return;
        }

        const room = String(roomId);

        const conversation = await Conversation.findOne({
          _id: room,
          type: "group",
          participants: user.id,
        });

        if (!conversation) {
          if (typeof ack === "function") {
            ack({ success: false, message: "Not a group member" });
          }
          return;
        }

        const otherMemberIds = getOtherMemberIds(conversation, user.id);
        const replyTo = await buildReplyTo(replyToMessageId);
        if (replyTo) {
          replyTo.senderName = replyTo.senderName || "";
        }

        const lastMessageText =
          trimmed || attachmentPreviewText(normalizedAttachment);

        const message = {
          messageId: crypto.randomUUID(),
          tempId,
          conversationId: conversation._id,
          senderId: socket.id,
          senderUserId: user.id,
          senderName: user.fullName,
          text: trimmed,
          attachment: normalizedAttachment,
          createdAt: new Date().toISOString(),
          status: "sent",
          type: "group",
          deliveredTo: [],
          readBy: [],
          expectedCount: otherMemberIds.length,
          replyTo,
          edited: false,
          deletedForEveryone: false,
        };

        const savedMessage = await Message.create({
          messageId: message.messageId,
          tempId: message.tempId || null,
          conversationId: conversation._id,
          senderUserId: user.id,
          senderSocketId: socket.id,
          receiverSocketId: "",
          text: message.text,
          attachment: normalizedAttachment || undefined,
          status: "sent",
          deliveredTo: [],
          readBy: [],
          replyTo,
          edited: false,
          deletedForEveryone: false,
          deletedFor: [],
        });

        const unreadInc = {};
        for (const memberId of otherMemberIds) {
          const chatOpen = isConversationOpenForUser(memberId, conversation._id);
          const muted = await isConversationMutedForUser(
            conversation._id,
            memberId
          );
          if (!chatOpen && !muted) {
            unreadInc[`unreadCounts.${memberId}`] = 1;
          }
        }

        await Conversation.findByIdAndUpdate(conversation._id, {
          $set: {
            lastMessage: savedMessage._id,
            lastMessageText,
            lastActivity: new Date(),
          },
          ...(Object.keys(unreadInc).length
            ? { $inc: unreadInc }
            : {}),
        });

        io.to(room).emit("receive_group_message", message);
        io.to(room).emit("conversation_updated");

        // Ensure sidebar badges refresh even if a member isn't in the room yet
        otherMemberIds.forEach((memberId) => {
          emitToUser(io, memberId, "conversation_updated");
        });
        emitToUser(io, user.id, "conversation_updated");

        if (typeof ack === "function") {
          ack({ success: true, message });
        }
      } catch (error) {
        console.error("group_message failed:", error);
        if (typeof ack === "function") {
          ack({ success: false, message: "Failed to send group message" });
        }
      }
    }
  );

  socket.on("group_message_delivered", async ({ messageId }) => {
    try {
      if (!messageId) return;

      const message = await Message.findOne({ messageId });
      if (!message || !message.conversationId) return;

      if (String(message.senderUserId) === String(user.id)) return;

      const conversation = await Conversation.findById(message.conversationId);
      if (!conversation || conversation.type !== "group") return;

      const isMember = conversation.participants.some(
        (id) => String(id) === String(user.id)
      );
      if (!isMember) return;

      await Message.updateOne(
        { messageId },
        { $addToSet: { deliveredTo: user.id } }
      );

      const updated = await Message.findOne({ messageId });
      const otherMemberIds = getOtherMemberIds(
        conversation,
        updated.senderUserId
      );
      const status = computeGroupStatus(updated, otherMemberIds);

      if (updated.status !== status) {
        updated.status = status;
        await updated.save();
      }

      const payload = toReceiptPayload(updated, otherMemberIds);
      io.to(String(conversation._id)).emit("group_message_status", payload);
    } catch (error) {
      console.error("group_message_delivered failed:", error);
    }
  });

  socket.on("group_message_read", async ({ messageId }) => {
    try {
      if (!messageId) return;

      const message = await Message.findOne({ messageId });
      if (!message || !message.conversationId) return;

      if (String(message.senderUserId) === String(user.id)) return;

      const conversation = await Conversation.findById(message.conversationId);
      if (!conversation || conversation.type !== "group") return;

      const isMember = conversation.participants.some(
        (id) => String(id) === String(user.id)
      );
      if (!isMember) return;

      await Message.updateOne(
        { messageId },
        {
          $addToSet: {
            deliveredTo: user.id,
            readBy: user.id,
          },
        }
      );

      const updated = await Message.findOne({ messageId });
      const otherMemberIds = getOtherMemberIds(
        conversation,
        updated.senderUserId
      );
      const status = computeGroupStatus(updated, otherMemberIds);

      if (updated.status !== status) {
        updated.status = status;
        await updated.save();
      }

      const payload = toReceiptPayload(updated, otherMemberIds);
      io.to(String(conversation._id)).emit("group_message_status", payload);
    } catch (error) {
      console.error("group_message_read failed:", error);
    }
  });

  // Phase 23 — edit (group)
  socket.on("edit_group_message", async ({ messageId, text }, ack) => {
    try {
      const message = await editOwnedMessage(user.id, messageId, text);
      const conversation = await Conversation.findById(message.conversationId);

      if (!conversation || conversation.type !== "group") {
        if (typeof ack === "function") {
          ack({ success: false, message: "Not a group message" });
        }
        return;
      }

      const payload = {
        ...toPublicMessage(message, user.fullName),
        type: "group",
      };

      io.to(String(conversation._id)).emit("message_edited", payload);

      if (typeof ack === "function") {
        ack({ success: true, message: payload });
      }
    } catch (error) {
      console.error("edit_group_message failed:", error);
      if (typeof ack === "function") {
        ack({ success: false, message: error.message });
      }
    }
  });

  // Phase 24 — delete (group)
  socket.on("delete_group_message", async ({ messageId, scope }, ack) => {
    try {
      const result = await deleteMessageForUser(
        user.id,
        messageId,
        scope || "me"
      );
      const conversation = await Conversation.findById(
        result.message.conversationId
      );

      const payload = {
        ...toPublicMessage(result.message, user.fullName),
        scope: result.scope,
        type: "group",
      };

      if (result.scope === "me") {
        emitToUser(io, user.id, "message_deleted", payload);
      } else if (conversation) {
        io.to(String(conversation._id)).emit("message_deleted", payload);
        io.to(String(conversation._id)).emit("conversation_updated");
      }

      if (typeof ack === "function") {
        ack({ success: true, message: payload });
      }
    } catch (error) {
      console.error("delete_group_message failed:", error);
      if (typeof ack === "function") {
        ack({ success: false, message: error.message });
      }
    }
  });
}

module.exports = {
  registerGroupSocketHandlers,
  joinUserGroupRooms,
};
