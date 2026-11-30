import { useEffect, useRef, useState } from "react";
import {
  Ban,
  CheckSquare,
  CircleAlert,
  Clock3,
  Download,
  Heart,
  Info,
  Link2,
  ListPlus,
  Palette,
  Search,
  ThumbsDown,
  Trash2,
  UserPlus,
  VolumeX,
  XCircle,
} from "lucide-react";

function MenuItem({
  icon: Icon,
  label,
  onClick,
  danger = false,
  hasSub = false,
  onMouseEnter,
}) {
  return (
    <button
      type="button"
      className={`wa-chat-menu-item${danger ? " is-danger" : ""}`}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
    >
      <Icon size={18} strokeWidth={1.75} />
      <span>{label}</span>
      {hasSub ? <span className="wa-chat-menu-caret">›</span> : null}
    </button>
  );
}

function ChatHeaderMenu({
  open,
  onClose,
  isGroup,
  isBlocked,
  onContactInfo,
  onSearch,
  onCloseChat,
  onBlock,
  onClearChat,
  onMute,
  onFavorite,
}) {
  const [submenu, setSubmenu] = useState(null); // mute | list | null
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setSubmenu(null);
      return;
    }

    function handleDocClick(e) {
      if (!rootRef.current?.contains(e.target)) {
        onClose?.();
      }
    }

    document.addEventListener("mousedown", handleDocClick);
    return () => document.removeEventListener("mousedown", handleDocClick);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="wa-chat-menu-wrap" ref={rootRef}>
      <div className="wa-chat-menu" role="menu">
        <MenuItem
          icon={Info}
          label={isGroup ? "Group info" : "Contact info"}
          onMouseEnter={() => setSubmenu(null)}
          onClick={() => {
            onContactInfo?.();
            onClose?.();
          }}
        />
        <MenuItem
          icon={Search}
          label="Search"
          onMouseEnter={() => setSubmenu(null)}
          onClick={() => {
            onSearch?.();
            onClose?.();
          }}
        />
        <MenuItem
          icon={CheckSquare}
          label="Select messages"
          onMouseEnter={() => setSubmenu(null)}
          onClick={() => onClose?.()}
        />
        <MenuItem
          icon={VolumeX}
          label="Mute notifications"
          hasSub
          onMouseEnter={() => setSubmenu("mute")}
          onClick={() => setSubmenu((s) => (s === "mute" ? null : "mute"))}
        />
        <MenuItem
          icon={Clock3}
          label="Disappearing messages"
          onMouseEnter={() => setSubmenu(null)}
          onClick={() => onClose?.()}
        />
        <MenuItem
          icon={Palette}
          label="Chat theme"
          onMouseEnter={() => setSubmenu(null)}
          onClick={() => onClose?.()}
        />
        <MenuItem
          icon={Heart}
          label="Add to Favorites"
          onMouseEnter={() => setSubmenu(null)}
          onClick={() => {
            onFavorite?.();
            onClose?.();
          }}
        />
        <MenuItem
          icon={ListPlus}
          label="Add to list"
          hasSub
          onMouseEnter={() => setSubmenu("list")}
          onClick={() => setSubmenu((s) => (s === "list" ? null : "list"))}
        />
        <MenuItem
          icon={Download}
          label="Export chat"
          onMouseEnter={() => setSubmenu(null)}
          onClick={() => onClose?.()}
        />
        <MenuItem
          icon={XCircle}
          label="Close chat"
          onMouseEnter={() => setSubmenu(null)}
          onClick={() => {
            onCloseChat?.();
            onClose?.();
          }}
        />

        <div className="wa-chat-menu-divider" />

        <MenuItem
          icon={Link2}
          label="Send call link"
          onMouseEnter={() => setSubmenu(null)}
          onClick={() => onClose?.()}
        />
        <MenuItem
          icon={UserPlus}
          label="New group call"
          onMouseEnter={() => setSubmenu(null)}
          onClick={() => onClose?.()}
        />

        <div className="wa-chat-menu-divider" />

        <MenuItem
          icon={ThumbsDown}
          label="Report"
          onMouseEnter={() => setSubmenu(null)}
          onClick={() => onClose?.()}
        />
        {!isGroup ? (
          <MenuItem
            icon={Ban}
            label={isBlocked ? "Unblock" : "Block"}
            onMouseEnter={() => setSubmenu(null)}
            onClick={() => {
              onBlock?.();
              onClose?.();
            }}
          />
        ) : null}
        <MenuItem
          icon={CircleAlert}
          label="Clear chat"
          onMouseEnter={() => setSubmenu(null)}
          onClick={() => {
            onClearChat?.();
            onClose?.();
          }}
        />
        <MenuItem
          icon={Trash2}
          label="Delete chat"
          danger
          onMouseEnter={() => setSubmenu(null)}
          onClick={() => onClose?.()}
        />
      </div>

      {submenu === "mute" ? (
        <div className="wa-chat-submenu" role="menu">
          <button
            type="button"
            onClick={() => {
              onMute?.("8h");
              onClose?.();
            }}
          >
            8 hours
          </button>
          <button
            type="button"
            onClick={() => {
              onMute?.("1w");
              onClose?.();
            }}
          >
            1 week
          </button>
          <button
            type="button"
            onClick={() => {
              onMute?.("always");
              onClose?.();
            }}
          >
            Always
          </button>
        </div>
      ) : null}

      {submenu === "list" ? (
        <div className="wa-chat-submenu" role="menu">
          <button type="button" onClick={() => onClose?.()}>
            + New list
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default ChatHeaderMenu;
