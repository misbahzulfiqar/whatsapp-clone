import { useMemo, useState } from "react";
import {
  Ban,
  Clock3,
  Download,
  Heart,
  Images,
  ListPlus,
  Lock,
  Palette,
  Pencil,
  Phone,
  Search,
  Star,
  ThumbsDown,
  Trash2,
  Video,
  Volume2,
  CircleMinus,
} from "lucide-react";
import { getUploadUrl } from "../../api/upload.api";
import { IconClose, getInitials } from "../ui/WaIcons";
import EditContactPanel from "./EditContactPanel";

function AvatarLightbox({ open, name, imageUrl, initials, onClose }) {
  if (!open) return null;

  return (
    <div className="wa-dp-overlay" role="dialog" aria-label="Profile photo">
      <div className="wa-dp-overlay-header">
        <div className="wa-dp-overlay-user">
          <span className="wa-dp-overlay-thumb">
            {imageUrl ? <img src={imageUrl} alt="" /> : initials}
          </span>
          <strong>{name}</strong>
        </div>
        <button
          type="button"
          className="wa-icon-btn"
          aria-label="Close"
          onClick={onClose}
        >
          <IconClose />
        </button>
      </div>

      <div className="wa-dp-overlay-stage" onClick={onClose}>
        <div
          className="wa-dp-overlay-image"
          onClick={(e) => e.stopPropagation()}
        >
          {imageUrl ? (
            <img src={imageUrl} alt={name} />
          ) : (
            <div className="wa-dp-overlay-fallback">{initials}</div>
          )}
        </div>
      </div>
    </div>
  );
}

function ContactInfoPanel({
  open,
  onClose,
  contact,
  messages = [],
  isBlocked = false,
  onSearch,
  onBlock,
  onClearChat,
  onDeleteChat,
  onFavorite,
  onMuteChange,
  onContactSaved,
}) {
  const [muted, setMuted] = useState(false);
  const [dpOpen, setDpOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const mediaItems = useMemo(() => {
    return messages
      .filter(
        (msg) =>
          msg.attachment?.url &&
          (msg.attachment.type === "image" || msg.attachment.type === "video")
      )
      .slice(-12)
      .reverse();
  }, [messages]);

  if (!open) return null;

  const name = contact?.fullName || "Contact";
  const phone = contact?.phone || "";
  const email = contact?.email || "";
  const about = contact?.about || "Hey there! I am using WhatsApp Clone.";
  const initials = getInitials(name);
  const imageUrl = contact?.profileImage || "";

  if (editOpen) {
    return (
      <aside className="wa-contact-info" aria-label="Edit contact">
        <EditContactPanel
          open
          contact={contact}
          onBack={() => setEditOpen(false)}
          onSave={(next) => {
            onContactSaved?.(next);
            setEditOpen(false);
          }}
          onDelete={() => {
            onDeleteChat?.();
            setEditOpen(false);
          }}
        />
      </aside>
    );
  }

  return (
    <>
      <aside className="wa-contact-info" aria-label="Contact info">
        <div className="wa-contact-info-header">
          <button
            type="button"
            className="wa-icon-btn"
            aria-label="Close"
            onClick={onClose}
          >
            <IconClose />
          </button>
          <h2>Contact info</h2>
          <button
            type="button"
            className="wa-icon-btn"
            aria-label="Edit contact"
            onClick={() => setEditOpen(true)}
          >
            <Pencil size={20} strokeWidth={1.75} />
          </button>
        </div>

        <div className="wa-contact-info-body">
          <div className="wa-contact-info-profile">
            <button
              type="button"
              className="wa-contact-info-avatar"
              aria-label="View profile photo"
              onClick={() => setDpOpen(true)}
            >
              {imageUrl ? <img src={imageUrl} alt="" /> : initials}
            </button>
            <h3>{name}</h3>
            <p className="wa-contact-info-phone">
              {phone || email || "No phone number"}
            </p>

            <div className="wa-contact-info-actions">
              <button type="button" className="wa-contact-info-action">
                <span className="wa-contact-info-action-icon">
                  <Phone size={20} strokeWidth={1.75} />
                </span>
                <span>Voice</span>
              </button>
              <button type="button" className="wa-contact-info-action">
                <span className="wa-contact-info-action-icon">
                  <Video size={20} strokeWidth={1.75} />
                </span>
                <span>Video</span>
              </button>
              <button
                type="button"
                className="wa-contact-info-action"
                onClick={() => {
                  onSearch?.();
                  onClose?.();
                }}
              >
                <span className="wa-contact-info-action-icon">
                  <Search size={20} strokeWidth={1.75} />
                </span>
                <span>Search</span>
              </button>
            </div>
          </div>

          <div className="wa-contact-info-about">
            <p>{about}</p>
          </div>

          <button
            type="button"
            className="wa-contact-info-row wa-contact-info-media"
          >
            <Images size={20} strokeWidth={1.75} />
            <span className="wa-contact-info-row-main">
              <strong>Media, links and docs</strong>
            </span>
            <span className="wa-contact-info-count">{mediaItems.length}</span>
            <span className="wa-contact-info-chevron">›</span>
          </button>

          {mediaItems.length > 0 ? (
            <div className="wa-contact-info-gallery">
              {mediaItems.slice(0, 4).map((msg) => {
                const src = getUploadUrl(msg.attachment.url);
                return (
                  <div
                    key={msg.messageId || msg.tempId}
                    className="wa-contact-info-thumb"
                  >
                    {msg.attachment.type === "video" ? (
                      <video src={src} muted />
                    ) : (
                      <img src={src} alt="" />
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}

          <div className="wa-contact-info-section">
            <button type="button" className="wa-contact-info-row">
              <Star size={20} strokeWidth={1.75} />
              <span>Starred messages</span>
              <span className="wa-contact-info-chevron">›</span>
            </button>

            <div className="wa-contact-info-row">
              <Volume2 size={20} strokeWidth={1.75} />
              <span>Mute notifications</span>
              <button
                type="button"
                className={`wa-toggle${muted ? " is-on" : ""}`}
                aria-pressed={muted}
                aria-label="Mute notifications"
                onClick={() => {
                  const next = !muted;
                  setMuted(next);
                  onMuteChange?.(next);
                }}
              >
                <span className="wa-toggle-knob" />
              </button>
            </div>

            <button type="button" className="wa-contact-info-row">
              <Clock3 size={20} strokeWidth={1.75} />
              <span className="wa-contact-info-row-main">
                <strong>Disappearing messages</strong>
                <small>Off</small>
              </span>
              <span className="wa-contact-info-chevron">›</span>
            </button>

            <button type="button" className="wa-contact-info-row">
              <Palette size={20} strokeWidth={1.75} />
              <span>Chat theme</span>
              <span className="wa-contact-info-chevron">›</span>
            </button>

            <button type="button" className="wa-contact-info-row">
              <Lock size={20} strokeWidth={1.75} />
              <span className="wa-contact-info-row-main">
                <strong>Encryption</strong>
                <small>
                  Messages are end-to-end encrypted. Click to verify.
                </small>
              </span>
            </button>
          </div>

          <div className="wa-contact-info-section">
            <div className="wa-contact-info-section-label">Groups in common</div>
            <p className="wa-contact-info-empty">No groups in common yet.</p>
          </div>

          <div className="wa-contact-info-section">
            <button
              type="button"
              className="wa-contact-info-row"
              onClick={() => onFavorite?.()}
            >
              <Heart size={20} strokeWidth={1.75} />
              <span>Add to Favorites</span>
            </button>
            <button type="button" className="wa-contact-info-row">
              <ListPlus size={20} strokeWidth={1.75} />
              <span>Add to list</span>
              <span className="wa-contact-info-chevron">›</span>
            </button>
            <button type="button" className="wa-contact-info-row">
              <Download size={20} strokeWidth={1.75} />
              <span>Export chat</span>
            </button>
          </div>

          <div className="wa-contact-info-section">
            <button
              type="button"
              className="wa-contact-info-row is-danger"
              onClick={() => onClearChat?.()}
            >
              <CircleMinus size={20} strokeWidth={1.75} />
              <span>Clear chat</span>
            </button>
            <button
              type="button"
              className="wa-contact-info-row is-danger"
              onClick={() => onBlock?.()}
            >
              <Ban size={20} strokeWidth={1.75} />
              <span>
                {isBlocked ? "Unblock" : "Block"} {name}
              </span>
            </button>
            <button type="button" className="wa-contact-info-row is-danger">
              <ThumbsDown size={20} strokeWidth={1.75} />
              <span>Report {name}</span>
            </button>
            <button
              type="button"
              className="wa-contact-info-row is-danger"
              onClick={() => onDeleteChat?.()}
            >
              <Trash2 size={20} strokeWidth={1.75} />
              <span>Delete chat</span>
            </button>
          </div>
        </div>
      </aside>

      <AvatarLightbox
        open={dpOpen}
        name={name}
        imageUrl={imageUrl}
        initials={initials}
        onClose={() => setDpOpen(false)}
      />
    </>
  );
}

export default ContactInfoPanel;
