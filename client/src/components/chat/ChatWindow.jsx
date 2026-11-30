import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  connectSocket,
  restoreSocketSession,
  socket,
} from "../../socket/socket";
import { getMessageHistory, getMessages } from "../../api/message.api";
import { getUploadUrl, uploadFile } from "../../api/upload.api";
import { blockUser, getUserById, unblockUser } from "../../api/user.api";
import { useAuthStore } from "../../store/useAuthStore";
import GroupAdminPanel from "../group/GroupAdminPanel";
import VoiceRecorder from "./VoiceRecorder";
import ChatSearchPanel from "./ChatSearchPanel";
import ChatHeaderMenu from "./ChatHeaderMenu";
import ContactInfoPanel from "./ContactInfoPanel";
import MessageBubble from "./MessageBubble";
import {
  IconAttach,
  IconBack,
  IconCalls,
  IconCamera,
  IconEmoji,
  IconMenu,
  IconSearch,
  IconSend,
  IconVideo,
  getInitials,
} from "../ui/WaIcons";
import { ChevronDown } from "lucide-react";

// Lazy-load emoji picker so it is not in the main JS bundle
const EmojiPickerPanel = lazy(() => import("./EmojiPickerPanel"));

function getTick(status) {
  if (status === "read") return "✓✓";
  if (status === "delivered") return "✓✓";
  if (status === "sent") return "✓";
  if (status === "failed") return "!";
  return "◌";
}

function formatLastSeen(dateValue) {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const time = date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  if (sameDay) return `today at ${time}`;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  if (isYesterday) return `yesterday at ${time}`;

  return `${date.toLocaleDateString()} at ${time}`;
}

function MessageAttachment({ attachment }) {
  if (!attachment?.url) return null;

  const src = getUploadUrl(attachment.url);

  if (attachment.type === "image") {
    return (
      <div style={{ marginTop: 6 }}>
        <img
          src={src}
          alt={attachment.fileName || "image"}
          style={{ maxWidth: 240, maxHeight: 240, display: "block" }}
        />
      </div>
    );
  }

  if (attachment.type === "video") {
    return (
      <div style={{ marginTop: 6 }}>
        <video src={src} controls style={{ maxWidth: 280 }}>
          Your browser does not support video.
        </video>
      </div>
    );
  }

  if (attachment.type === "voice") {
    return (
      <div style={{ marginTop: 6 }}>
        <audio src={src} controls />
        <div>
          <small>🎤 Voice message</small>
        </div>
      </div>
    );
  }

  return (
    <div style={{ marginTop: 6 }}>
      <a href={src} target="_blank" rel="noreferrer">
        📄 {attachment.fileName || "Document"}
      </a>
    </div>
  );
}

function ChatWindow({ activeConversation, onBack }) {
  const currentUser = useAuthStore((state) => state.user);

  const [text, setText] = useState("");
  const [messages, setMessages] = useState([]);
  const [presenceUsers, setPresenceUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [statusText, setStatusText] = useState("");
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const [socketId, setSocketId] = useState(socket.id || "");
  const [isSocketConnected, setIsSocketConnected] = useState(socket.connected);
  const [replyTo, setReplyTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [pendingAttachment, setPendingAttachment] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockTargetUserId, setBlockTargetUserId] = useState(null);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [searchPanelOpen, setSearchPanelOpen] = useState(false);
  const [contactInfoOpen, setContactInfoOpen] = useState(false);
  const [contactDetails, setContactDetails] = useState(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const textInputRef = useRef(null);

  const isGroupMode = activeConversation?.type === "group";
  const isPrivateConversation = activeConversation?.type === "private";

  const selectedPresence = presenceUsers.find(
    (user) => user.socketId === selectedUser
  );

  const privatePeerUserId =
    (isPrivateConversation && activeConversation?.participant?.id) ||
    selectedPresence?.userId ||
    blockTargetUserId;

  const visibleMessages = messages.filter((msg) => {
    if (msg.hiddenForMe) return false;
    const deletedFor = (msg.deletedFor || []).map(String);
    return !deletedFor.includes(String(currentUser?.id));
  });

  useEffect(() => {
    const handleConnect = () => {
      setSocketId(socket.id || "");
      setIsSocketConnected(true);
      setStatusText("");
      // Phase 31 — restore open conversation + rooms after reconnect
      restoreSocketSession(activeConversation);
    };

    const handleDisconnect = () => {
      setSocketId("");
      setIsSocketConnected(false);
      setStatusText("Connection lost. Reconnecting…");
    };

    const handleReconnectAttempt = () => {
      setIsSocketConnected(false);
      setStatusText("Reconnecting…");
    };

    const handleReconnect = () => {
      setSocketId(socket.id || "");
      setIsSocketConnected(true);
      setStatusText("Reconnected");
      restoreSocketSession(activeConversation);
      window.setTimeout(() => setStatusText(""), 2000);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.io.on("reconnect_attempt", handleReconnectAttempt);
    socket.io.on("reconnect", handleReconnect);

    if (socket.connected) {
      setSocketId(socket.id || "");
      setIsSocketConnected(true);
      restoreSocketSession(activeConversation);
    } else {
      connectSocket();
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.io.off("reconnect_attempt", handleReconnectAttempt);
      socket.io.off("reconnect", handleReconnect);
    };
  }, [activeConversation]);

  // Only treat the chat as "open" while this tab is focused — otherwise
  // leave it closed so the peer gets grey ticks + unread badges, not blue.
  useEffect(() => {
    function markVisibleIncomingRead() {
      if (!activeConversation?.id || document.hidden) return;
      setMessages((prev) =>
        prev.map((msg) => {
          if (
            msg.from !== "other" ||
            !msg.messageId ||
            msg.status === "read"
          ) {
            return msg;
          }
          if (isGroupMode) {
            socket.emit("group_message_read", {
              messageId: msg.messageId,
            });
          } else {
            socket.emit("message_read", {
              messageId: msg.messageId,
              senderId: msg.senderSocketId || msg.senderUserId,
            });
          }
          return { ...msg, status: "read" };
        })
      );
    }

    function handleVisibility() {
      if (document.hidden) {
        socket.emit("conversation_closed");
        return;
      }
      if (activeConversation?.id) {
        restoreSocketSession(activeConversation);
        markVisibleIncomingRead();
      }
    }

    if (!document.hidden && activeConversation?.id) {
      restoreSocketSession(activeConversation);
    }

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      socket.emit("conversation_closed");
    };
  }, [activeConversation, isGroupMode]);

  useEffect(() => {
    setReplyTo(null);
    setEditingMessage(null);
    setPendingAttachment(null);
    setText("");
    setIsBlocked(false);
    setIsOtherTyping(false);
  }, [activeConversation?.id, isGroupMode]);

  useEffect(() => {
    setEmojiOpen(false);
    setHeaderMenuOpen(false);
    setSearchPanelOpen(false);
    setContactInfoOpen(false);
    setContactDetails(null);
  }, [activeConversation?.id]);

  useEffect(() => {
    if (isVoiceRecording) setEmojiOpen(false);
  }, [isVoiceRecording]);

  async function openContactInfo() {
    if (isGroupMode) {
      setStatusText("Group info coming soon");
      return;
    }

    const peerId = privatePeerUserId || activeConversation?.participant?.id;
    const base = {
      fullName:
        activeConversation?.participant?.fullName ||
        selectedPresence?.fullName ||
        "Contact",
      phone: activeConversation?.participant?.phone || "",
      email: activeConversation?.participant?.email || "",
      profileImage: activeConversation?.participant?.profileImage || "",
      about: "Hey there! I am using WhatsApp Clone.",
    };

    setContactDetails(base);
    setSearchPanelOpen(false);
    setHeaderMenuOpen(false);
    setContactInfoOpen(true);

    if (!peerId) return;

    try {
      const res = await getUserById(peerId);
      const data = res.data?.data;
      if (data) {
        setContactDetails({
          fullName: data.fullName || base.fullName,
          phone: data.phone || base.phone,
          email: data.email || base.email,
          profileImage: data.profileImage || base.profileImage,
          about: data.about || base.about,
        });
        setIsBlocked(Boolean(data.isBlocked));
      }
    } catch (error) {
      console.error("Failed to load contact info:", error);
    }
  }

  // Private chat from sidebar: load history by conversation + bind peer socket if online
  useEffect(() => {
    if (!isPrivateConversation || !activeConversation?.id) return;

    let cancelled = false;
    const peerId = String(activeConversation.participant?.id || "");

    async function loadPrivateChat() {
      try {
        const res = await getMessages(activeConversation.id);
        if (cancelled) return;

        const canMarkRead = document.visibilityState === "visible";
        const history = (res.data?.data || []).map((msg) => {
          const from =
            String(msg.senderUserId) === String(currentUser?.id)
              ? "me"
              : "other";
          if (
            canMarkRead &&
            from === "other" &&
            msg.messageId &&
            msg.status !== "read"
          ) {
            socket.emit("message_read", {
              messageId: msg.messageId,
              senderId: msg.senderSocketId || msg.senderUserId,
            });
            return { ...msg, from, status: "read" };
          }
          return { ...msg, from };
        });
        setMessages(history);
      } catch (error) {
        console.error("Failed to load messages:", error);
        if (!cancelled) setStatusText("Failed to load messages");
      }

      if (peerId) {
        const peerOnline = presenceUsers.find(
          (u) =>
            String(u.userId) === peerId &&
            u.status === "online" &&
            u.socketId !== socket.id
        );
        setSelectedUser(peerOnline?.socketId || "");
        if (peerOnline) {
          setStatusText(`${peerOnline.fullName || "User"} is online`);
        } else {
          setStatusText("");
        }
      }
    }

    loadPrivateChat();

    return () => {
      cancelled = true;
    };
  }, [
    isPrivateConversation,
    activeConversation?.id,
    activeConversation?.participant?.id,
    currentUser?.id,
  ]);

  // Keep selectedUser in sync when peer comes online/offline
  useEffect(() => {
    if (!isPrivateConversation || !privatePeerUserId) return;

    const peerOnline = presenceUsers.find(
      (u) =>
        String(u.userId) === String(privatePeerUserId) &&
        u.status === "online" &&
        u.socketId !== socket.id
    );

    if (peerOnline?.socketId && peerOnline.socketId !== selectedUser) {
      setSelectedUser(peerOnline.socketId);
    }
  }, [presenceUsers, isPrivateConversation, privatePeerUserId, selectedUser]);

  function insertEmoji(emoji) {
    const input = textInputRef.current;
    const value = text || "";
    const start = input?.selectionStart ?? value.length;
    const end = input?.selectionEnd ?? value.length;
    const next = `${value.slice(0, start)}${emoji}${value.slice(end)}`;
    setText(next);

    window.requestAnimationFrame(() => {
      if (!input) return;
      const caret = start + emoji.length;
      input.focus();
      input.setSelectionRange(caret, caret);
    });
  }

  useEffect(() => {
    const peerId =
      (isPrivateConversation && activeConversation?.participant?.id) ||
      selectedPresence?.userId;

    if (!peerId || isGroupMode) {
      setBlockTargetUserId(null);
      setIsBlocked(false);
      return;
    }

    setBlockTargetUserId(peerId);

    let cancelled = false;

    async function loadBlockStatus() {
      try {
        const res = await getUserById(peerId);
        if (!cancelled) {
          setIsBlocked(Boolean(res.data?.data?.isBlocked));
        }
      } catch (error) {
        console.error("Failed to load block status:", error);
      }
    }

    loadBlockStatus();

    return () => {
      cancelled = true;
    };
  }, [
    isGroupMode,
    isPrivateConversation,
    activeConversation?.participant?.id,
    selectedPresence?.userId,
  ]);

  useEffect(() => {
    if (!isGroupMode || !activeConversation?.id) return;

    setSelectedUser("");
    setMessages([]);
    setStatusText(`Group: ${activeConversation.groupName}`);

    if (socket.connected) {
      socket.emit("join_group", { roomId: activeConversation.id });
    }

    const handleGroupMessage = (message) => {
      if (String(message.conversationId) !== String(activeConversation.id)) {
        return;
      }

      const fromMe =
        String(message.senderUserId) === String(currentUser?.id);

      setMessages((prev) => {
        const existingIndex = prev.findIndex(
          (msg) =>
            msg.messageId === message.messageId ||
            (message.tempId && msg.tempId === message.tempId)
        );

        if (existingIndex !== -1) {
          const next = [...prev];
          next[existingIndex] = {
            ...prev[existingIndex],
            ...message,
            tempId: message.tempId || prev[existingIndex].tempId,
            from: fromMe ? "me" : "other",
            status: message.status || prev[existingIndex].status || "sent",
            deliveredTo: message.deliveredTo || [],
            readBy: message.readBy || [],
          };
          return next;
        }

        return [
          ...prev,
          {
            ...message,
            from: fromMe ? "me" : "other",
            deliveredTo: message.deliveredTo || [],
            readBy: message.readBy || [],
          },
        ];
      });

      if (!fromMe && message.messageId) {
        socket.emit("group_message_delivered", {
          messageId: message.messageId,
        });
        if (document.visibilityState === "visible" && !document.hidden) {
          socket.emit("group_message_read", {
            messageId: message.messageId,
          });
        }
      }
    };

    const handleGroupStatus = (payload) => {
      if (!payload?.messageId) return;

      setMessages((prev) =>
        prev.map((msg) =>
          msg.messageId === payload.messageId
            ? {
                ...msg,
                status: payload.status,
                deliveredTo: payload.deliveredTo || msg.deliveredTo || [],
                readBy: payload.readBy || msg.readBy || [],
                expectedCount:
                  payload.expectedCount ?? msg.expectedCount ?? 0,
              }
            : msg
        )
      );
    };

    const rejoinOnConnect = () => {
      restoreSocketSession(activeConversation);
    };

    socket.on("receive_group_message", handleGroupMessage);
    socket.on("group_message_status", handleGroupStatus);
    socket.on("connect", rejoinOnConnect);

    return () => {
      socket.off("receive_group_message", handleGroupMessage);
      socket.off("group_message_status", handleGroupStatus);
      socket.off("connect", rejoinOnConnect);
    };
  }, [activeConversation, isGroupMode, currentUser?.id]);

  useEffect(() => {
    const handleOnlineUsers = (users) => {
      const others = users.filter((user) => user.socketId !== socket.id);

      setPresenceUsers((prev) => {
        const map = new Map(prev.map((u) => [u.socketId, u]));

        others.forEach((user) => {
          map.set(user.socketId, {
            ...user,
            status: "online",
            lastSeenAt: null,
          });
        });

        return Array.from(map.values());
      });
    };

    const handleUserOnline = (user) => {
      if (user.socketId === socket.id) return;

      setPresenceUsers((prev) => {
        const exists = prev.some((u) => u.socketId === user.socketId);
        if (exists) {
          return prev.map((u) =>
            u.socketId === user.socketId
              ? { ...u, status: "online", lastSeenAt: null }
              : u
          );
        }
        return [...prev, { ...user, lastSeenAt: null }];
      });

      if (selectedUser === user.socketId) {
        setStatusText(`${user.fullName || user.socketId} is online`);
      }
    };

    const handleUserOffline = (user) => {
      setPresenceUsers((prev) =>
        prev.map((u) =>
          u.socketId === user.socketId
            ? {
                ...u,
                status: "offline",
                lastSeenAt: user.lastSeenAt,
              }
            : u
        )
      );

      if (selectedUser === user.socketId) {
        setStatusText(`Last seen at ${formatLastSeen(user.lastSeenAt)}`);
      }
    };

    const handleReceive = (message) => {
      if (isGroupMode) return;

      // Never treat our own echoed sends as incoming
      if (
        String(message.senderUserId || "") === String(currentUser?.id) ||
        message.senderId === socket.id
      ) {
        return;
      }

      const peerId = String(
        activeConversation?.participant?.id || privatePeerUserId || ""
      );
      const fromPeer =
        Boolean(peerId) &&
        (String(message.senderUserId || "") === peerId ||
          (selectedUser && message.senderId === selectedUser));

      const forThisChat =
        (activeConversation?.id &&
          String(message.conversationId) ===
            String(activeConversation.id)) ||
        fromPeer;

      // Always ack delivery when this device receives the event
      if (message.messageId) {
        socket.emit("message_delivered", {
          messageId: message.messageId,
          senderId: message.senderId,
        });
      }

      if (!forThisChat) return;

      setMessages((prev) => {
        if (
          prev.some(
            (msg) =>
              msg.messageId === message.messageId ||
              (message.tempId && msg.tempId === message.tempId)
          )
        ) {
          return prev;
        }
        return [
          ...prev,
          { ...message, from: "other", status: message.status || "delivered" },
        ];
      });

      // Blue ticks only when this chat is open AND the tab is focused
      if (
        message.messageId &&
        document.visibilityState === "visible" &&
        !document.hidden
      ) {
        socket.emit("message_read", {
          messageId: message.messageId,
          senderId: message.senderId,
        });
        setMessages((prev) =>
          prev.map((msg) =>
            msg.messageId === message.messageId
              ? { ...msg, status: "read" }
              : msg
          )
        );
      }
    };

    const handleDelivered = ({ messageId, status }) => {
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.messageId !== messageId) return msg;
          // Never downgrade from read → delivered
          if (msg.status === "read") return msg;
          return { ...msg, status: status || "delivered" };
        })
      );
    };

    const handleRead = ({ messageId, status }) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.messageId === messageId
            ? { ...msg, status: status || "read" }
            : msg
        )
      );
    };

    const handleTypingStart = ({ from }) => {
      if (from === selectedUser) {
        setIsOtherTyping(true);
      }
    };

    const handleTypingStop = ({ from }) => {
      if (from === selectedUser) {
        setIsOtherTyping(false);
      }
    };

    const handleMessageEdited = (payload) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.messageId === payload.messageId
            ? {
                ...msg,
                text: payload.text,
                edited: true,
                updatedAt: payload.updatedAt,
              }
            : msg
        )
      );
    };

    const handleMessageDeleted = (payload) => {
      if (payload.scope === "me") {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.messageId === payload.messageId
              ? { ...msg, hiddenForMe: true }
              : msg
          )
        );
        return;
      }

      setMessages((prev) =>
        prev.map((msg) =>
          msg.messageId === payload.messageId
            ? {
                ...msg,
                text: "This message was deleted",
                deletedForEveryone: true,
                edited: false,
                replyTo: null,
                attachment: null,
              }
            : msg
        )
      );
    };

    socket.on("online_users", handleOnlineUsers);
    socket.on("user_online", handleUserOnline);
    socket.on("user_offline", handleUserOffline);
    socket.on("receive_message", handleReceive);
    socket.on("message_delivered", handleDelivered);
    socket.on("message_read", handleRead);
    socket.on("typing:start", handleTypingStart);
    socket.on("typing:stop", handleTypingStop);
    socket.on("message_edited", handleMessageEdited);
    socket.on("message_deleted", handleMessageDeleted);

    return () => {
      socket.off("online_users", handleOnlineUsers);
      socket.off("user_online", handleUserOnline);
      socket.off("user_offline", handleUserOffline);
      socket.off("receive_message", handleReceive);
      socket.off("message_delivered", handleDelivered);
      socket.off("message_read", handleRead);
      socket.off("typing:start", handleTypingStart);
      socket.off("typing:stop", handleTypingStop);
      socket.off("message_edited", handleMessageEdited);
      socket.off("message_deleted", handleMessageDeleted);
    };
  }, [
    selectedUser,
    isGroupMode,
    activeConversation?.id,
    activeConversation?.participant?.id,
    privatePeerUserId,
    currentUser?.id,
  ]);

  async function handleSelectUser(userId) {
    setSelectedUser(userId);
    setIsOtherTyping(false);
    setReplyTo(null);
    setEditingMessage(null);
    setPendingAttachment(null);

    const user = presenceUsers.find((u) => u.socketId === userId);
    if (user?.status === "offline") {
      setStatusText(`Last seen at ${formatLastSeen(user.lastSeenAt)}`);
    } else if (user?.status === "online") {
      setStatusText(`${user.fullName || userId} is online`);
    }

    try {
      const res = await getMessageHistory(socket.id, userId);
      const history = (res.data?.data || []).map((msg) => ({
        messageId: msg.messageId,
        tempId: msg.tempId,
        senderId: msg.senderSocketId,
        receiverId: msg.receiverSocketId,
        text: msg.deletedForEveryone
          ? "This message was deleted"
          : msg.text,
        createdAt: msg.createdAt,
        updatedAt: msg.updatedAt,
        status: msg.status,
        replyTo: msg.replyTo || null,
        edited: Boolean(msg.edited),
        deletedForEveryone: Boolean(msg.deletedForEveryone),
        deletedFor: msg.deletedFor || [],
        attachment: msg.attachment || null,
        from: msg.senderSocketId === socket.id ? "me" : "other",
      }));

      setMessages(history);
    } catch (error) {
      console.error("Failed to load history:", error);
      setMessages([]);
    }
  }

  function handleTextChange(e) {
    const value = e.target.value;
    setText(value);

    if (isGroupMode || !selectedUser || editingMessage) return;

    socket.emit("typing:start", { to: selectedUser });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing:stop", { to: selectedUser });
    }, 1000);
  }

  function startReply(msg) {
    if (msg.deletedForEveryone) return;
    setEditingMessage(null);
    setReplyTo({
      messageId: msg.messageId,
      text: msg.text || (msg.attachment ? `[${msg.attachment.type}]` : ""),
      senderName: msg.from === "me" ? "You" : msg.senderName || "Other",
    });
  }

  function startEdit(msg) {
    if (msg.from !== "me" || msg.deletedForEveryone) return;
    setReplyTo(null);
    setPendingAttachment(null);
    setEditingMessage(msg);
    setText(msg.text || "");
  }

  function cancelComposerMode() {
    setReplyTo(null);
    setEditingMessage(null);
    setPendingAttachment(null);
    setText("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleFileSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const res = await uploadFile(file);
      setPendingAttachment(res.data.data);
      setEditingMessage(null);
    } catch (error) {
      console.error("Upload failed:", error);
      setStatusText(error.response?.data?.message || "File upload failed");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } finally {
      setIsUploading(false);
    }
  }

  function handleDelete(msg, scope) {
    if (!msg?.messageId) return;

    const eventName = isGroupMode ? "delete_group_message" : "delete_message";

    socket.emit(eventName, { messageId: msg.messageId, scope }, (response) => {
      if (!response?.success) {
        setStatusText(response?.message || "Delete failed");
      }
    });
  }

  function clearAttachmentInputs() {
    setPendingAttachment(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleToggleBlock() {
    if (!privatePeerUserId) return;

    try {
      if (isBlocked) {
        await unblockUser(privatePeerUserId);
        setIsBlocked(false);
        setStatusText("User unblocked");
      } else {
        await blockUser(privatePeerUserId);
        setIsBlocked(true);
        setStatusText("User blocked — they cannot message you");
      }
    } catch (error) {
      setStatusText(error.response?.data?.message || "Block action failed");
    }
  }

  function handleSend(e, attachmentOverride = null) {
    if (e?.preventDefault) e.preventDefault();

    const trimmed = attachmentOverride ? "" : text.trim();
    const attachmentPayload = attachmentOverride || pendingAttachment;
    if (!trimmed && !attachmentPayload) return;
    if (isUploading) return;

    if (!isGroupMode && isBlocked) {
      setStatusText("You blocked this user. Unblock to send messages.");
      return;
    }

    if (!socket.connected) {
      connectSocket();
      setStatusText("Socket disconnected — reconnecting. Try again.");
      return;
    }

    if (editingMessage && !attachmentOverride) {
      if (!trimmed) return;
      const eventName = isGroupMode ? "edit_group_message" : "edit_message";
      socket.emit(
        eventName,
        { messageId: editingMessage.messageId, text: trimmed },
        (response) => {
          if (!response?.success) {
            setStatusText(response?.message || "Edit failed");
            return;
          }
          setEditingMessage(null);
          setText("");
        }
      );
      return;
    }

    const tempId = crypto.randomUUID();
    const replyPayload = replyTo
      ? {
          messageId: replyTo.messageId,
          text: replyTo.text,
          senderName: replyTo.senderName,
        }
      : null;

    if (isGroupMode) {
      setMessages((prev) => [
        ...prev,
        {
          tempId,
          messageId: tempId,
          text: trimmed,
          attachment: attachmentPayload,
          createdAt: new Date().toISOString(),
          status: "sending",
          from: "me",
          senderName: currentUser?.fullName || "Me",
          deliveredTo: [],
          readBy: [],
          expectedCount: (activeConversation.participants || []).length - 1,
          replyTo: replyPayload,
          edited: false,
        },
      ]);

      socket.emit(
        "group_message",
        {
          roomId: activeConversation.id,
          text: trimmed,
          tempId,
          replyToMessageId: replyTo?.messageId || null,
          attachment: attachmentPayload,
        },
        (response) => {
          if (!response?.success) {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.tempId === tempId ? { ...msg, status: "failed" } : msg
              )
            );
            return;
          }

          setMessages((prev) =>
            prev.map((msg) =>
              msg.tempId === tempId
                ? {
                    ...response.message,
                    tempId,
                    from: "me",
                    status: response.message.status || "sent",
                    deliveredTo: response.message.deliveredTo || [],
                    readBy: response.message.readBy || [],
                  }
                : msg
            )
          );
        }
      );

      setText("");
      setReplyTo(null);
      clearAttachmentInputs();
      return;
    }

    const peerUserId =
      privatePeerUserId ||
      activeConversation?.participant?.id ||
      null;

    if (!peerUserId && !selectedUser) {
      setStatusText("Open a chat with a contact first");
      return;
    }

    if (selectedUser) {
      socket.emit("typing:stop", { to: selectedUser });
    }
    setIsOtherTyping(false);

    setMessages((prev) => [
      ...prev,
      {
        tempId,
        messageId: tempId,
        senderId: socket.id,
        receiverId: selectedUser || peerUserId,
        text: trimmed,
        attachment: attachmentPayload,
        createdAt: new Date().toISOString(),
        status: "sending",
        from: "me",
        replyTo: replyPayload,
        edited: false,
      },
    ]);

    let settled = false;
    const failTimer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      setMessages((prev) =>
        prev.map((msg) =>
          msg.tempId === tempId ? { ...msg, status: "failed" } : msg
        )
      );
      setStatusText("Message not sent — click ! to retry");
    }, 8000);

    socket.emit(
      "send_message",
      {
        text: trimmed,
        to: selectedUser || undefined,
        toUserId: peerUserId ? String(peerUserId) : undefined,
        tempId,
        replyToMessageId: replyTo?.messageId || null,
        attachment: attachmentPayload,
      },
      (response) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(failTimer);

        if (!response?.success) {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.tempId === tempId ? { ...msg, status: "failed" } : msg
            )
          );
          setStatusText(response?.message || "Failed to send");
          return;
        }

        setMessages((prev) =>
          prev.map((msg) =>
            msg.tempId === tempId
              ? {
                  ...response.message,
                  tempId,
                  from: "me",
                  status: response.message?.status || "sent",
                }
              : msg
          )
        );
      }
    );

    setText("");
    setReplyTo(null);
    clearAttachmentInputs();
  }

  const chatTitle = isGroupMode
    ? activeConversation?.groupName || "Group"
    : activeConversation?.participant?.fullName ||
      selectedPresence?.fullName ||
      "Chat";

  const chatSubtitle = !activeConversation
    ? ""
    : isGroupMode
      ? "Group chat"
      : isBlocked
        ? "Blocked"
        : selectedPresence?.status === "online"
          ? "online"
          : selectedPresence?.lastSeenAt
            ? `last seen ${formatLastSeen(selectedPresence.lastSeenAt)}`
            : isPrivateConversation
              ? "click here for contact info"
              : "click here for group info";

  if (!activeConversation && !selectedUser) {
    return (
      <section className="wa-empty-state wa-desktop-only">
        <div className="wa-empty-illustration" aria-hidden="true" />
        <h2>WhatsApp Clone for Windows</h2>
        <p>
          Send and receive messages without keeping your phone online. Use
          WhatsApp on up to 4 linked devices and 1 phone at the same time.
        </p>
        {!isSocketConnected && (
          <p className="socket-status-text" style={{ marginTop: 16 }}>
            Connecting… {statusText}
          </p>
        )}
      </section>
    );
  }

  return (
    <section
      className={`wa-chat${
        searchPanelOpen || contactInfoOpen ? " has-side-panel" : ""
      }`}
    >
      <div className="wa-chat-primary">
      <header className="wa-chat-header">
        <div className="wa-chat-header-left">
          <button
            type="button"
            className="wa-icon-btn wa-mobile-only"
            aria-label="Back"
            onClick={() => onBack?.()}
          >
            <IconBack />
          </button>
          <button
            type="button"
            className="wa-chat-header-profile"
            onClick={openContactInfo}
            aria-label="Open contact info"
          >
            <span className="wa-chat-avatar">
              {activeConversation?.participant?.profileImage ? (
                <img
                  src={getUploadUrl(activeConversation.participant.profileImage)}
                  alt=""
                />
              ) : (
                getInitials(chatTitle)
              )}
            </span>
            <div className="wa-chat-header-text">
              <h2>{chatTitle}</h2>
              <p>
                {isOtherTyping ? "typing…" : chatSubtitle}
                {!isSocketConnected ? " · reconnecting…" : ""}
              </p>
            </div>
          </button>
        </div>

        <div className="wa-chat-header-actions">
          <button type="button" className="wa-icon-btn" aria-label="Video call">
            <IconVideo />
          </button>
          <button type="button" className="wa-icon-btn" aria-label="Voice call">
            <IconCalls />
          </button>
          <button
            type="button"
            className="wa-icon-btn"
            aria-label="Search messages"
            onClick={() => {
              setHeaderMenuOpen(false);
              setSearchPanelOpen(true);
            }}
          >
            <IconSearch />
          </button>
          <button
            type="button"
            className="wa-icon-btn"
            aria-label="Menu"
            onClick={(e) => {
              e.stopPropagation();
              setHeaderMenuOpen((open) => !open);
            }}
          >
            <IconMenu />
          </button>

          <ChatHeaderMenu
            open={headerMenuOpen}
            onClose={() => setHeaderMenuOpen(false)}
            isGroup={isGroupMode}
            isBlocked={isBlocked}
            onContactInfo={openContactInfo}
            onSearch={() => {
              setContactInfoOpen(false);
              setSearchPanelOpen(true);
            }}
            onCloseChat={() => onBack?.()}
            onBlock={handleToggleBlock}
            onClearChat={() => {
              setMessages([]);
              setStatusText("Chat cleared locally");
            }}
            onMute={(duration) => {
              setStatusText(
                duration === "always"
                  ? "Notifications muted"
                  : `Muted for ${duration === "8h" ? "8 hours" : "1 week"}`
              );
            }}
            onFavorite={() => setStatusText("Added to Favorites")}
          />
        </div>
      </header>

      {isGroupMode && activeConversation?.id && (
        <div className="wa-admin-inline">
          <GroupAdminPanel
            groupId={activeConversation.id}
            canManage={Boolean(activeConversation.isAdmin)}
          />
        </div>
      )}

      {!isGroupMode && !isPrivateConversation && (
        <div className="wa-admin-inline">
          <label>
            Send to:{" "}
            <select
              value={selectedUser}
              onChange={(e) => handleSelectUser(e.target.value)}
            >
              <option value="">Select a user</option>
              {presenceUsers
                .filter(
                  (user) =>
                    user.status === "online" && user.socketId !== socket.id
                )
                .map((user) => (
                  <option key={user.socketId} value={user.socketId}>
                    {user.fullName || user.socketId}
                  </option>
                ))}
            </select>
          </label>
        </div>
      )}

      <div className="wa-messages" id="wa-messages-scroll">
        {visibleMessages.length > 0 && (
          <div className="wa-date-pill">
            <span>Today</span>
          </div>
        )}

        {visibleMessages.map((msg) => (
          <MessageBubble
            key={msg.messageId || msg.tempId}
            msg={msg}
            mine={msg.from === "me"}
            avatarUrl={
              msg.from === "me"
                ? currentUser?.profileImage || ""
                : activeConversation?.type === "group"
                  ? ""
                  : activeConversation?.participant?.profileImage || ""
            }
            avatarName={
              msg.from === "me"
                ? currentUser?.fullName || ""
                : msg.senderName ||
                  activeConversation?.participant?.fullName ||
                  ""
            }
            onReply={startReply}
            onEdit={startEdit}
            onDelete={handleDelete}
            onRetry={(failedMsg) => {
              if (!failedMsg?.text && !failedMsg?.attachment) return;
              setText(failedMsg.text || "");
              setMessages((prev) =>
                prev.filter(
                  (item) =>
                    item.tempId !== failedMsg.tempId &&
                    item.messageId !== failedMsg.messageId
                )
              );
              setStatusText("Retrying… click Send");
            }}
            onReact={(target, emoji) => {
              setMessages((prev) =>
                prev.map((item) => {
                  if (
                    item.messageId !== target.messageId &&
                    item.tempId !== target.tempId
                  ) {
                    return item;
                  }
                  const existing = item.reactions || [];
                  const has = existing.some((r) => r.emoji === emoji);
                  return {
                    ...item,
                    reactions: has
                      ? existing.filter((r) => r.emoji !== emoji)
                      : [...existing, { emoji }],
                  };
                })
              );
            }}
          />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {visibleMessages.length > 4 ? (
        <button
          type="button"
          className="wa-messages-scroll-btn"
          aria-label="Scroll to bottom"
          onClick={() =>
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
          }
        >
          <ChevronDown size={22} strokeWidth={1.75} />
        </button>
      ) : null}

      {isBlocked && (
        <div className="wa-composer-context">
          <span>You blocked this user. Messaging is disabled.</span>
          <button type="button" onClick={handleToggleBlock}>
            Unblock
          </button>
        </div>
      )}

      {(replyTo || editingMessage || pendingAttachment) && !isBlocked && (
        <div className="wa-composer-context">
          <span>
            {editingMessage
              ? "Editing message…"
              : replyTo
                ? `Replying to ${replyTo.senderName}: ${replyTo.text}`
                : `Attached: ${pendingAttachment?.fileName}`}
          </span>
          <button
            type="button"
            onClick={
              pendingAttachment && !replyTo && !editingMessage
                ? clearAttachmentInputs
                : cancelComposerMode
            }
          >
            ✕
          </button>
        </div>
      )}

      <div className="wa-composer-shell">
        {emojiOpen ? (
          <Suspense fallback={null}>
            <EmojiPickerPanel
              open={emojiOpen}
              onClose={() => setEmojiOpen(false)}
              onSelect={insertEmoji}
            />
          </Suspense>
        ) : null}

        <form className="wa-composer-bar" onSubmit={handleSend}>
          <VoiceRecorder
            disabled={Boolean(editingMessage) || isUploading || isBlocked}
            onActiveChange={setIsVoiceRecording}
            showSendInsteadOfMic={Boolean(
              text.trim() || pendingAttachment || editingMessage
            )}
            sendDisabled={isUploading || (!isGroupMode && isBlocked)}
            sendLabel={editingMessage ? "Save" : "Send"}
            sendContent={
              editingMessage ? "✓" : isUploading ? "…" : <IconSend />
            }
            onUploaded={(attachment) => {
              setEditingMessage(null);
              setEmojiOpen(false);
              handleSend(null, attachment);
            }}
            onError={(message) => setStatusText(message)}
            idleComposer={
              <>
                <button
                  type="button"
                  className="wa-icon-btn wa-composer-attach"
                  aria-label="Attach"
                  disabled={
                    Boolean(editingMessage) || isUploading || isBlocked
                  }
                  onClick={() => {
                    setEmojiOpen(false);
                    fileInputRef.current?.click();
                  }}
                >
                  <IconAttach />
                </button>

                <button
                  type="button"
                  className="wa-icon-btn wa-composer-emoji"
                  aria-label="Emoji"
                  disabled={isBlocked}
                  onClick={() => setEmojiOpen((open) => !open)}
                >
                  <IconEmoji />
                </button>

                <input
                  ref={textInputRef}
                  type="text"
                  className="wa-composer-text"
                  value={text}
                  onChange={handleTextChange}
                  onFocus={() => setEmojiOpen(false)}
                  disabled={(!isGroupMode && isBlocked) || isUploading}
                  placeholder={
                    !isGroupMode && isBlocked
                      ? "Unblock to send messages..."
                      : editingMessage
                        ? "Edit your message..."
                        : pendingAttachment
                          ? "Add a caption (optional)..."
                          : "Type a message"
                  }
                />

                <button
                  type="button"
                  className="wa-icon-btn wa-mobile-only wa-composer-camera"
                  aria-label="Camera"
                  disabled={isBlocked}
                >
                  <IconCamera />
                </button>
              </>
            }
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/mp4,video/webm,video/quicktime,.pdf,.doc,.docx,.txt,audio/*"
            onChange={handleFileSelected}
            disabled={Boolean(editingMessage) || isUploading || isBlocked}
          />
        </form>
      </div>
      </div>

      <ChatSearchPanel
        open={searchPanelOpen && !contactInfoOpen}
        onClose={() => setSearchPanelOpen(false)}
        messages={visibleMessages}
        onJumpToMessage={(msg) => {
          setSearchPanelOpen(false);
          const el = document.getElementById(
            `wa-msg-${msg.messageId || msg.tempId}`
          );
          el?.scrollIntoView({ behavior: "smooth", block: "center" });
        }}
      />

      <ContactInfoPanel
        open={contactInfoOpen}
        onClose={() => setContactInfoOpen(false)}
        contact={contactDetails}
        messages={visibleMessages}
        isBlocked={isBlocked}
        onSearch={() => {
          setContactInfoOpen(false);
          setSearchPanelOpen(true);
        }}
        onBlock={handleToggleBlock}
        onClearChat={() => {
          setMessages([]);
          setStatusText("Chat cleared locally");
          setContactInfoOpen(false);
        }}
        onDeleteChat={() => {
          setStatusText("Delete chat is not wired to the server yet");
          onBack?.();
        }}
        onFavorite={() => setStatusText("Added to Favorites")}
        onMuteChange={(muted) =>
          setStatusText(muted ? "Notifications muted" : "Notifications unmuted")
        }
        onContactSaved={(next) => {
          setContactDetails(next);
          setStatusText("Contact updated");
        }}
      />
    </section>
  );
}

export default ChatWindow;
