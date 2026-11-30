const Message = require("../models/Message");
const Conversation = require("../models/Conversation");

async function getMessageHistory(req, res, next) {
  try {
    const { me, with: otherUser } = req.query;

    if (!me || !otherUser) {
      return res.status(400).json({
        success: false,
        message: "me and with query params are required",
      });
    }

    const userId = req.user?.id;

    const messages = await Message.find({
      $or: [
        { senderSocketId: me, receiverSocketId: otherUser },
        { senderSocketId: otherUser, receiverSocketId: me },
        { senderUserId: me, receiverUserId: otherUser },
        { senderUserId: otherUser, receiverUserId: me },
      ],
      ...(userId ? { deletedFor: { $nin: [userId] } } : {}),
    })
      .sort({ createdAt: 1 })
      .lean();

    const data = messages.map((msg) => ({
      ...msg,
      text: msg.deletedForEveryone ? "This message was deleted" : msg.text,
    }));

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
}

async function getMessages(req, res, next) {
  try {
    const conversationId = req.params.id;
    const userId = req.user.id;

    const conversation = await Conversation.findById(conversationId).lean();
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const isMember = (conversation.participants || []).some(
      (id) => String(id) === String(userId)
    );
    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: "Not a conversation member",
      });
    }

    const messages = await Message.find({
      conversationId,
      deletedFor: { $nin: [userId] },
    })
      .sort({ createdAt: 1 })
      .lean();

    const data = messages.map((msg) => ({
      messageId: msg.messageId,
      tempId: msg.tempId,
      conversationId: msg.conversationId,
      senderUserId: msg.senderUserId,
      receiverUserId: msg.receiverUserId,
      senderSocketId: msg.senderSocketId,
      receiverSocketId: msg.receiverSocketId,
      text: msg.deletedForEveryone ? "This message was deleted" : msg.text,
      attachment: msg.attachment,
      createdAt: msg.createdAt,
      status: msg.status,
      replyTo: msg.replyTo,
      edited: msg.edited,
      deletedForEveryone: msg.deletedForEveryone,
      deletedFor: msg.deletedFor,
      deliveredTo: msg.deliveredTo,
      readBy: msg.readBy,
    }));

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function searchMessages(req, res, next) {
  try {
    const q = (req.query.q || "").trim();

    if (!q) {
      return res.json({ success: true, data: [] });
    }

    const myConversations = await Conversation.find({
      participants: req.user.id,
    })
      .select("_id type groupName participants")
      .populate("participants", "fullName")
      .lean();

    const conversationIds = myConversations.map((c) => c._id);
    const conversationMap = new Map(
      myConversations.map((c) => [String(c._id), c])
    );

    const messages = await Message.find({
      conversationId: { $in: conversationIds },
      deletedForEveryone: { $ne: true },
      deletedFor: { $nin: [req.user.id] },
      text: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" },
    })
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();

    const data = messages.map((message) => {
      const conversation = conversationMap.get(String(message.conversationId));
      let conversationTitle = "Chat";

      if (conversation?.type === "group") {
        conversationTitle = conversation.groupName || "Group";
      } else if (conversation?.participants?.length) {
        const other = conversation.participants.find(
          (p) => String(p._id) !== String(req.user.id)
        );
        conversationTitle = other?.fullName || "Private chat";
      }

      return {
        messageId: message.messageId,
        conversationId: message.conversationId,
        conversationTitle,
        text: message.text,
        createdAt: message.createdAt,
      };
    });

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function sendMessage(req, res, next) {
  try {
    res.status(501).json({
      success: false,
      message: "Send message via socket (send_message)",
    });
  } catch (error) {
    next(error);
  }
}

async function markAsDelivered(req, res, next) {
  try {
    res.status(501).json({
      success: false,
      message: "Mark delivered via socket",
    });
  } catch (error) {
    next(error);
  }
}

async function markAsRead(req, res, next) {
  try {
    res.status(501).json({
      success: false,
      message: "Mark read via socket",
    });
  } catch (error) {
    next(error);
  }
}

async function editMessage(req, res, next) {
  try {
    res.status(501).json({
      success: false,
      message: "Edit message via socket (edit_message)",
    });
  } catch (error) {
    next(error);
  }
}

async function deleteMessage(req, res, next) {
  try {
    res.status(501).json({
      success: false,
      message: "Delete message via socket",
    });
  } catch (error) {
    next(error);
  }
}

async function addReaction(req, res, next) {
  try {
    res.status(501).json({
      success: false,
      message: "Reactions not implemented yet",
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getMessageHistory,
  getMessages,
  searchMessages,
  sendMessage,
  markAsDelivered,
  markAsRead,
  editMessage,
  deleteMessage,
  addReaction,
};
