import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Archive, Bell, BellOff, ChevronDown, Pin, ShieldBan } from "lucide-react";
import {
  listConversations,
  updateConversationSettings,
} from "../../api/conversation.api";
import { blockUser } from "../../api/user.api";
import { getUploadUrl } from "../../api/upload.api";
import { socket } from "../../socket/socket";
import { getInitials } from "../ui/WaIcons";
import StatusTicks from "../chat/StatusTicks";

function formatTime(dateValue) {
  if (!dateValue) return "";
  return new Date(dateValue).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatVoiceDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

function ListMic() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="5.7" y="1" width="4.6" height="8" rx="2.3" fill="currentColor" />
      <path
        d="M3.5 7.2a4.5 4.5 0 0 0 9 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M8 11.8V14.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function VoiceListPreview({ message }) {
  const [duration, setDuration] = useState(message.duration || 0);

  useEffect(() => {
    if ((message.duration || 0) > 0 || !message.url) return undefined;

    const audio = document.createElement("audio");
    audio.preload = "metadata";
    let done = false;

    function finish() {
      if (done) return;
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
      done = true;
      setDuration(audio.duration);
      audio.src = "";
    }

    function handleMetadata() {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        finish();
        return;
      }
      const onTime = () => {
        audio.removeEventListener("timeupdate", onTime);
        finish();
        if (audio.paused) audio.currentTime = 0;
      };
      audio.addEventListener("timeupdate", onTime);
      try {
        audio.currentTime = 1e101;
      } catch {
        /* duration stays unknown */
      }
    }

    audio.addEventListener("loadedmetadata", handleMetadata);
    audio.src = getUploadUrl(message.url);

    return () => {
      done = true;
      audio.removeEventListener("loadedmetadata", handleMetadata);
      audio.src = "";
    };
  }, [message.duration, message.url]);

  const tickStatus =
    message.status === "read" ||
    message.status === "delivered" ||
    message.status === "sent"
      ? message.status
      : "sent";

  return (
    <>
      {message.fromMe ? (
        <span
          className={`wa-ticks${tickStatus === "read" ? " is-read" : ""}${
            tickStatus === "delivered" ? " is-delivered" : ""
          }`}
        >
          <StatusTicks status={tickStatus} />
        </span>
      ) : null}
      <span className="wa-chat-voice-mic">
        <ListMic />
      </span>
      <span>{formatVoiceDuration(duration)}</span>
    </>
  );
}

export function ChatPreview({ conversation, emptyLabel = "No messages yet" }) {
  const preview = conversation.lastMessage;
  if (preview?.deleted) {
    return <span className="wa-chat-preview">This message was deleted</span>;
  }
  if (preview?.type === "voice") {
    return (
      <span className="wa-chat-preview wa-chat-voice">
        <VoiceListPreview message={preview} />
      </span>
    );
  }
  return (
    <span className="wa-chat-preview">
      {preview?.text || conversation.lastMessageText || emptyLabel}
    </span>
  );
}

function ConversationList({
  onSelectConversation,
  activeConversationId,
  listFilter = "all",
}) {
  const [conversations, setConversations] = useState([]);
  const [menu, setMenu] = useState(null);

  async function loadConversations() {
    try {
      const res = await listConversations();
      setConversations(res.data?.data || []);
    } catch (error) {
      console.error("Failed to load conversations:", error);
    }
  }

  useEffect(() => {
    loadConversations();

    const handleUpdated = () => {
      loadConversations();
    };

    socket.on("conversation_updated", handleUpdated);

    return () => {
      socket.off("conversation_updated", handleUpdated);
    };
  }, []);

  useEffect(() => {
    function closeMenu() {
      setMenu(null);
    }
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, []);

  const visibleConversations = useMemo(() => {
    if (listFilter === "archived") {
      return conversations.filter((item) => item.archived);
    }

    const active = conversations.filter((item) => !item.archived);

    if (listFilter === "unread") {
      return active.filter((item) => item.unreadCount > 0);
    }
    if (listFilter === "groups") {
      return active.filter((item) => item.type === "group");
    }
    if (listFilter === "favorites") {
      return active.filter((item) => item.pinned);
    }
    return active;
  }, [conversations, listFilter]);

  function handleSelect(conversation) {
    onSelectConversation?.(conversation);
  }

  function openMenu(event, conversation) {
    event.preventDefault();
    event.stopPropagation();
    const menuWidth = 248;
    const menuHeight = conversation.type === "private" ? 210 : 168;
    const x = Math.min(event.clientX, window.innerWidth - menuWidth - 8);
    const y =
      event.clientY + menuHeight > window.innerHeight - 8
        ? Math.max(8, event.clientY - menuHeight)
        : event.clientY;
    setMenu({ id: conversation.id, x, y });
  }

  async function handleBlock(event, conversation) {
    event.stopPropagation();
    event.preventDefault();
    setMenu(null);
    const userId = conversation.participant?.id;
    if (!userId) return;
    try {
      await blockUser(userId);
    } catch (error) {
      console.error("Failed to block user:", error);
    }
  }

  async function handleSetting(event, conversation, settings) {
    event.stopPropagation();
    event.preventDefault();
    setMenu(null);

    try {
      const res = await updateConversationSettings(conversation.id, settings);
      const updated = res.data?.data;
      if (!updated) {
        await loadConversations();
        return;
      }

      setConversations((prev) =>
        prev.map((item) =>
          String(item.id) === String(updated.id) ? { ...item, ...updated } : item
        )
      );
      socket.emit("conversation_opened", { conversationId: conversation.id });
    } catch (error) {
      console.error("Failed to update conversation settings:", error);
    }
  }

  if (conversations.length === 0) {
    return (
      <div className="wa-conversation-list">
        <p className="wa-conversation-empty">No conversations yet.</p>
      </div>
    );
  }

  if (visibleConversations.length === 0) {
    return (
      <div className="wa-conversation-list">
        <p className="wa-conversation-empty">
          {listFilter === "favorites" ? "No favorite chats" : "No chats in this filter."}
        </p>
        {listFilter === "favorites" ? (
          <p className="wa-conversation-empty">
            Favorites appear when you pin chats.
          </p>
        ) : null}
      </div>
    );
  }

  const openConversation = menu
    ? visibleConversations.find((item) => String(item.id) === String(menu.id))
    : null;

  return (
    <div className="wa-conversation-list">
      {visibleConversations.map((conversation) => {
        const title =
          conversation.type === "group"
            ? conversation.groupName
            : conversation.participant?.fullName || "Unknown";
        const isActive =
          String(activeConversationId) === String(conversation.id);
        const hasUnread = conversation.unreadCount > 0;
        const photo = conversation.participant?.profileImage;

        return (
          <div key={conversation.id}>
            <button
              type="button"
              className={`wa-chat-row${isActive ? " is-active" : ""}`}
              onClick={() => handleSelect(conversation)}
              onContextMenu={(e) => openMenu(e, conversation)}
            >
              <span className="wa-chat-avatar">
                {photo ? (
                  <img src={getUploadUrl(photo)} alt="" />
                ) : (
                  getInitials(title)
                )}
              </span>
              <span className="wa-chat-main">
                <span className="wa-chat-top">
                  <span className="wa-chat-name">{title}</span>
                  <span className={`wa-chat-time${hasUnread ? " has-unread" : ""}`}>
                    {formatTime(conversation.lastActivity)}
                  </span>
                </span>
                <span className="wa-chat-bottom">
                  <ChatPreview conversation={conversation} />
                  <span className="wa-chat-meta">
                    {conversation.pinned ? (
                      <span className="wa-chat-flags" title="Pinned">
                        📌
                      </span>
                    ) : null}
                    {conversation.muted ? (
                      <span className="wa-chat-flags" title="Muted">
                        🔇
                      </span>
                    ) : null}
                    {hasUnread ? (
                      <span className="wa-unread-badge">
                        {conversation.unreadCount}
                      </span>
                    ) : null}
                    <span
                      role="button"
                      tabIndex={0}
                      className="wa-chat-more"
                      onClick={(e) => openMenu(e, conversation)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") openMenu(e, conversation);
                      }}
                      aria-label="Chat options"
                    >
                      <ChevronDown size={18} strokeWidth={2} />
                    </span>
                  </span>
                </span>
              </span>
            </button>

          </div>
        );
      })}

      {openConversation
        ? createPortal(
        <div
          className="wa-row-menu"
          style={{ left: menu.x, top: menu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={(e) =>
              handleSetting(e, openConversation, {
                archived: !openConversation.archived,
              })
            }
          >
            <Archive size={20} strokeWidth={1.75} />
            {openConversation.archived ? "Unarchive chat" : "Archive chat"}
          </button>
          <button
            type="button"
            onClick={(e) =>
              handleSetting(e, openConversation, {
                muted: !openConversation.muted,
              })
            }
          >
            {openConversation.muted ? (
              <Bell size={20} strokeWidth={1.75} />
            ) : (
              <BellOff size={20} strokeWidth={1.75} />
            )}
            {openConversation.muted ? "Unmute" : "Mute notifications"}
          </button>
          <button
            type="button"
            onClick={(e) =>
              handleSetting(e, openConversation, {
                pinned: !openConversation.pinned,
              })
            }
          >
            <Pin size={20} strokeWidth={1.75} />
            {openConversation.pinned ? "Unpin chat" : "Pin chat"}
          </button>
          {openConversation.type !== "group" && openConversation.participant?.id ? (
            <>
              <div className="wa-row-menu-divider" />
              <button type="button" onClick={(e) => handleBlock(e, openConversation)}>
                <ShieldBan size={20} strokeWidth={1.75} />
                Block
              </button>
            </>
          ) : null}
        </div>,
            document.body
          )
        : null}
    </div>
  );
}

export default ConversationList;
