const crypto = require("crypto");
const Message = require("../models/Message");
const Conversation = require("../models/Conversation");
const {
  findOrCreatePrivateConversation,
  resetUnreadCount,
  isConversationMutedForUser,
} = require("../services/conversation.service");
const { isBlockedEitherWay } = require("../services/user.service");
const {
  buildReplyTo,
  editOwnedMessage,
  deleteMessageForUser,
  toPublicMessage,
  normalizeAttachment,
  attachmentPreviewText,
} = require("../services/message.actions");
const {
  emitToUser,
  getUserIdBySocketId,
} = require("./auth.socket");
const {
  setOpenConversation,
  clearOpenConversation,
  isConversationOpenForUser,
} = require("./openConversation.tracker");

function registerMessageSocketHandlers(io, socket, onlineUsers) {
  const currentUserId = socket.data.user.id;
  const currentUserName = socket.data.user.fullName;

  socket.on("conversation_opened", async ({ conversationId }) => {
    if (!conversationId) return;

    setOpenConversation(socket.id, conversationId);

    await resetUnreadCount(conversationId, currentUserId);

    emitToUser(io, currentUserId, "conversation_updated");
  });

  socket.on("conversation_closed", () => {
    clearOpenConversation(socket.id);
  });

  socket.on(
    "send_message",
    async (
      { text, to, toUserId, tempId, replyToMessageId, attachment },
      ack
    ) => {
      try {
        const trimmed = (text || "").trim();
        const normalizedAttachment = normalizeAttachment(attachment);
        const senderUserId = socket.data.user.id;

        // Prefer userId (conversation chat). Fall back to live socket id.
        let receiverUserId = toUserId ? String(toUserId) : null;
        let receiverSocketId = null;

        if (!receiverUserId && to) {
          const receiver = onlineUsers.get(to);
          if (receiver?.userId) {
            receiverUserId = String(receiver.userId);
            receiverSocketId = to;
          } else {
            receiverUserId = getUserIdBySocketId(to);
            receiverSocketId = to;
          }
        }

        if ((!trimmed && !normalizedAttachment) || !receiverUserId) {
          if (typeof ack === "function") {
            ack({
              success: false,
              message: "Invalid payload — open a chat with a user first",
            });
          }
          return;
        }

        if (String(receiverUserId) === String(senderUserId)) {
          // Message yourself still allowed
        }

        const blocked = await isBlockedEitherWay(senderUserId, receiverUserId);
        if (blocked) {
          if (typeof ack === "function") {
            ack({
              success: false,
              message: "Cannot message this user (blocked)",
            });
          }
          return;
        }

        const conversation = await findOrCreatePrivateConversation(
          senderUserId,
          receiverUserId
        );

        const replyTo = await buildReplyTo(replyToMessageId);
        if (replyTo) {
          replyTo.senderName = replyTo.senderName || "";
        }

        const lastMessageText =
          trimmed || attachmentPreviewText(normalizedAttachment);

        const message = {
          messageId: crypto.randomUUID(),
          tempId,
          senderId: socket.id,
          receiverId: receiverSocketId || receiverUserId,
          senderUserId,
          receiverUserId,
          conversationId: conversation._id,
          text: trimmed,
          attachment: normalizedAttachment,
          createdAt: new Date().toISOString(),
          status: "sent",
          replyTo,
          edited: false,
          deletedForEveryone: false,
        };

        const savedMessage = await Message.create({
          messageId: message.messageId,
          tempId: message.tempId,
          conversationId: conversation._id,
          senderUserId,
          receiverUserId,
          senderSocketId: message.senderId,
          receiverSocketId: receiverSocketId || undefined,
          text: message.text,
          attachment: normalizedAttachment || undefined,
          status: "sent",
          replyTo,
          edited: false,
          deletedForEveryone: false,
          deletedFor: [],
        });

        const isReceiverChatOpen = isConversationOpenForUser(
          receiverUserId,
          conversation._id
        );
        const isMuted = await isConversationMutedForUser(
          conversation._id,
          receiverUserId
        );

        if (isReceiverChatOpen || isMuted) {
          await Conversation.findByIdAndUpdate(conversation._id, {
            lastMessage: savedMessage._id,
            lastMessageText,
            lastActivity: new Date(),
          });
        } else {
          await Conversation.findByIdAndUpdate(conversation._id, {
            $set: {
              lastMessage: savedMessage._id,
              lastMessageText,
              lastActivity: new Date(),
            },
            $inc: {
              [`unreadCounts.${String(receiverUserId)}`]: 1,
            },
          });
        }

        // Fan-out to ALL devices of the receiver (works even if "to" socket changed)
        const deliveredCount = emitToUser(
          io,
          receiverUserId,
          "receive_message",
          message
        );

        // If at least one device is online, mark delivered immediately
        if (deliveredCount > 0) {
          await Message.updateOne(
            { messageId: message.messageId },
            { $set: { status: "delivered" } }
          );
          message.status = "delivered";
          emitToUser(io, senderUserId, "message_delivered", {
            messageId: message.messageId,
            status: "delivered",
          });
        }

        emitToUser(io, senderUserId, "conversation_updated");
        emitToUser(io, receiverUserId, "conversation_updated");

        if (typeof ack === "function") {
          ack({ success: true, message });
        }
      } catch (error) {
        console.error("Failed to save message:", error);
        if (typeof ack === "function") {
          ack({ success: false, message: "Failed to save message" });
        }
      }
    }
  );

  socket.on("message_delivered", async ({ messageId, senderId }) => {
    if (!messageId || !senderId) return;

    await Message.updateOne(
      { messageId },
      { $set: { status: "delivered" } }
    );

    const senderUserId = getUserIdBySocketId(senderId);
    const payload = { messageId, status: "delivered" };

    if (senderUserId) {
      emitToUser(io, senderUserId, "message_delivered", payload);
    } else {
      io.to(senderId).emit("message_delivered", payload);
    }
  });

  socket.on("message_read", async ({ messageId, senderId }) => {
    if (!messageId) return;

    const existing = await Message.findOne({ messageId }).lean();
    if (!existing) return;

    // Only the receiver can mark a private message as read
    if (
      existing.receiverUserId &&
      String(existing.receiverUserId) !== String(currentUserId)
    ) {
      return;
    }

    await Message.updateOne({ messageId }, { $set: { status: "read" } });

    const senderUserId =
      (existing.senderUserId && String(existing.senderUserId)) ||
      getUserIdBySocketId(senderId);
    const payload = { messageId, status: "read" };

    if (senderUserId) {
      emitToUser(io, senderUserId, "message_read", payload);
    } else if (senderId) {
      io.to(senderId).emit("message_read", payload);
    }
  });

  socket.on("edit_message", async ({ messageId, text }, ack) => {
    try {
      const message = await editOwnedMessage(currentUserId, messageId, text);
      const payload = {
        ...toPublicMessage(message, currentUserName),
        type: "private",
      };

      emitToUser(io, currentUserId, "message_edited", payload);

      if (message.receiverUserId) {
        emitToUser(io, message.receiverUserId, "message_edited", payload);
      } else if (message.receiverSocketId) {
        const receiverUserId = getUserIdBySocketId(message.receiverSocketId);
        if (receiverUserId) {
          emitToUser(io, receiverUserId, "message_edited", payload);
        } else {
          io.to(message.receiverSocketId).emit("message_edited", payload);
        }
      }

      if (typeof ack === "function") {
        ack({ success: true, message: payload });
      }
    } catch (error) {
      console.error("edit_message failed:", error);
      if (typeof ack === "function") {
        ack({ success: false, message: error.message });
      }
    }
  });

  socket.on("delete_message", async ({ messageId, scope }, ack) => {
    try {
      const result = await deleteMessageForUser(
        currentUserId,
        messageId,
        scope || "me"
      );
      const payload = {
        ...toPublicMessage(result.message, currentUserName),
        scope: result.scope,
        type: "private",
      };

      if (result.scope === "me") {
        emitToUser(io, currentUserId, "message_deleted", payload);
      } else {
        emitToUser(io, currentUserId, "message_deleted", payload);

        if (result.message.receiverUserId) {
          emitToUser(
            io,
            result.message.receiverUserId,
            "message_deleted",
            payload
          );
        } else if (result.message.receiverSocketId) {
          const receiverUserId = getUserIdBySocketId(
            result.message.receiverSocketId
          );
          if (receiverUserId) {
            emitToUser(io, receiverUserId, "message_deleted", payload);
          } else {
            io.to(result.message.receiverSocketId).emit(
              "message_deleted",
              payload
            );
          }
        }
      }

      if (typeof ack === "function") {
        ack({ success: true, message: payload });
      }
    } catch (error) {
      console.error("delete_message failed:", error);
      if (typeof ack === "function") {
        ack({ success: false, message: error.message });
      }
    }
  });

  socket.on("disconnect", () => {
    clearOpenConversation(socket.id);
  });
}

module.exports = {
  registerMessageSocketHandlers,
};
