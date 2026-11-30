import { useEffect, useRef, useState } from "react";
import {
  Copy,
  Forward,
  Info,
  Pin,
  Reply,
  Smile,
  Star,
  Trash2,
  ChevronDown,
  Plus,
} from "lucide-react";
import EmojiPicker, { EmojiStyle, Theme } from "emoji-picker-react";
import { getUploadUrl } from "../../api/upload.api";
import StatusTicks from "./StatusTicks";
import VoiceMessage from "./VoiceMessage";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

function formatMessageTime(dateValue) {
  if (!dateValue) return "";
  return new Date(dateValue).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function MessageTime({ msg, mine, onRetry }) {
  return (
    <span className="wa-bubble-meta">
      <span>{formatMessageTime(msg.createdAt)}</span>
      {mine && !msg.deletedForEveryone ? (
        <button
          type="button"
          className={`wa-ticks${
            msg.status === "read"
              ? " is-read"
              : msg.status === "delivered"
                ? " is-delivered"
                : msg.status === "failed"
                  ? " is-failed"
                  : ""
          }`}
          title={
            msg.status === "failed"
              ? "Not sent. Click to retry"
              : msg.status || "sending"
          }
          onClick={() => {
            if (msg.status === "failed") onRetry?.(msg);
          }}
        >
          <StatusTicks status={msg.status} />
        </button>
      ) : null}
    </span>
  );
}

function MessageAttachment({ attachment, mine, avatarUrl, avatarName, messageId }) {
  if (!attachment?.url) return null;
  const src = getUploadUrl(attachment.url);

  if (attachment.type === "image") {
    return (
      <div className="wa-bubble-media">
        <img src={src} alt={attachment.fileName || "image"} />
      </div>
    );
  }

  if (attachment.type === "video") {
    return (
      <div className="wa-bubble-media">
        <video src={src} controls />
      </div>
    );
  }

  if (attachment.type === "voice") {
    return (
      <VoiceMessage
        src={src}
        mine={mine}
        avatarUrl={avatarUrl}
        avatarName={avatarName}
        messageId={messageId || src}
      />
    );
  }

  return (
    <div className="wa-bubble-media">
      <a href={src} target="_blank" rel="noreferrer">
        📄 {attachment.fileName || "Document"}
      </a>
    </div>
  );
}

function MessageBubble({
  msg,
  mine,
  avatarUrl = "",
  avatarName = "",
  onReply,
  onEdit,
  onDelete,
  onRetry,
  onReact,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [reactOpen, setReactOpen] = useState(false);
  const [fullReactOpen, setFullReactOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!menuOpen && !reactOpen && !fullReactOpen) return;

    function handleDoc(e) {
      if (!rootRef.current?.contains(e.target)) {
        setMenuOpen(false);
        setReactOpen(false);
        setFullReactOpen(false);
      }
    }

    document.addEventListener("mousedown", handleDoc);
    return () => document.removeEventListener("mousedown", handleDoc);
  }, [menuOpen, reactOpen, fullReactOpen]);

  function handleCopy() {
    if (msg.text) navigator.clipboard?.writeText(msg.text);
    setMenuOpen(false);
  }

  function handleReact(emoji) {
    onReact?.(msg, emoji);
    setReactOpen(false);
    setFullReactOpen(false);
    setMenuOpen(false);
  }

  const reactions = msg.reactions || [];
  const showTicks = mine && !msg.deletedForEveryone;
  const hasAttachment = Boolean(msg.attachment?.url) && !msg.deletedForEveryone;
  const isVoice =
    msg.attachment?.type === "voice" && !msg.deletedForEveryone;

  return (
    <div
      ref={rootRef}
      id={`wa-msg-${msg.messageId || msg.tempId}`}
      className={`wa-bubble-row ${mine ? "is-me" : "is-other"}`}
    >
      <div className={`wa-bubble-wrap ${mine ? "is-me" : "is-other"}`}>
        <div
          className={`wa-bubble ${mine ? "is-me" : "is-other"}${
            isVoice ? " is-voice" : ""
          }`}
        >
          {!msg.deletedForEveryone ? (
            <button
              type="button"
              className="wa-bubble-chevron"
              aria-label="Message options"
              onClick={() => {
                setReactOpen(false);
                setFullReactOpen(false);
                setMenuOpen((v) => !v);
              }}
            >
              <ChevronDown size={16} strokeWidth={2} />
            </button>
          ) : null}

          <div className={`wa-bubble-main${showTicks ? " has-ticks" : ""}`}>
            {msg.replyTo && (
              <div className="wa-bubble-reply">
                <strong>{msg.replyTo.senderName || "Reply"}</strong>
                {msg.replyTo.text}
              </div>
            )}

            {msg.deletedForEveryone ? (
              <p className="wa-bubble-text">
                <em>This message was deleted</em>
                <span className="wa-bubble-time-space" aria-hidden="true" />
              </p>
            ) : (
              <>
                {msg.text ? (
                  <p className="wa-bubble-text">
                    {msg.text}
                    {msg.edited ? (
                      <span className="wa-bubble-edited"> Edited</span>
                    ) : null}
                    {!hasAttachment ? (
                      <span className="wa-bubble-time-space" aria-hidden="true" />
                    ) : null}
                  </p>
                ) : null}
                <MessageAttachment
                  attachment={msg.attachment}
                  mine={mine}
                  avatarUrl={avatarUrl}
                  avatarName={avatarName}
                  messageId={msg.messageId || msg.tempId}
                />
                {hasAttachment && !isVoice ? (
                  <span
                    className="wa-bubble-time-space is-block"
                    aria-hidden="true"
                  />
                ) : null}
              </>
            )}

            <MessageTime msg={msg} mine={mine} onRetry={onRetry} />
          </div>

          {reactions.length > 0 ? (
            <div className="wa-bubble-reactions">
              {reactions.map((item) => (
                <span key={item.emoji} className="wa-bubble-reaction-chip">
                  {item.emoji}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {!msg.deletedForEveryone ? (
          <button
            type="button"
            className="wa-bubble-react-btn"
            aria-label="React"
            onClick={() => {
              setMenuOpen(false);
              setFullReactOpen(false);
              setReactOpen((v) => !v);
            }}
          >
            <Smile size={18} strokeWidth={1.75} />
          </button>
        ) : null}

        {reactOpen ? (
          <div className={`wa-react-bar ${mine ? "is-me" : "is-other"}`}>
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="wa-react-bar-emoji"
                onClick={() => handleReact(emoji)}
              >
                {emoji}
              </button>
            ))}
            <button
              type="button"
              className="wa-react-bar-plus"
              aria-label="More reactions"
              onClick={() => {
                setFullReactOpen(true);
                setReactOpen(false);
              }}
            >
              <Plus size={18} strokeWidth={2} />
            </button>
          </div>
        ) : null}

        {fullReactOpen ? (
          <div className={`wa-react-full ${mine ? "is-me" : "is-other"}`}>
            <EmojiPicker
              onEmojiClick={(emojiData) => handleReact(emojiData.emoji)}
              theme={Theme.LIGHT}
              emojiStyle={EmojiStyle.APPLE}
              searchPlaceHolder="Search reaction"
              previewConfig={{ showPreview: false }}
              skinTonesDisabled
              height={320}
              width={320}
            />
          </div>
        ) : null}

        {menuOpen ? (
          <div className={`wa-msg-menu ${mine ? "is-me" : "is-other"}`}>
            <button type="button" onClick={() => setMenuOpen(false)}>
              <Info size={18} strokeWidth={1.75} />
              Message info
            </button>
            <button
              type="button"
              onClick={() => {
                onReply?.(msg);
                setMenuOpen(false);
              }}
            >
              <Reply size={18} strokeWidth={1.75} />
              Reply
            </button>
            <button type="button" onClick={handleCopy}>
              <Copy size={18} strokeWidth={1.75} />
              Copy
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setReactOpen(true);
              }}
            >
              <Smile size={18} strokeWidth={1.75} />
              React
            </button>
            <button type="button" onClick={() => setMenuOpen(false)}>
              <Forward size={18} strokeWidth={1.75} />
              Forward
            </button>
            <button type="button" onClick={() => setMenuOpen(false)}>
              <Pin size={18} strokeWidth={1.75} />
              Pin
            </button>
            <button type="button" onClick={() => setMenuOpen(false)}>
              <Star size={18} strokeWidth={1.75} />
              Star
            </button>
            {mine ? (
              <button
                type="button"
                onClick={() => {
                  onEdit?.(msg);
                  setMenuOpen(false);
                }}
              >
                <PencilIcon />
                Edit
              </button>
            ) : null}
            <div className="wa-msg-menu-divider" />
            <button
              type="button"
              className="is-danger"
              onClick={() => {
                onDelete?.(msg, mine ? "everyone" : "me");
                setMenuOpen(false);
              }}
            >
              <Trash2 size={18} strokeWidth={1.75} />
              Delete
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function PencilIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default MessageBubble;
