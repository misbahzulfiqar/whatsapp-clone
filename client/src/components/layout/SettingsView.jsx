import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Bot,
  CircleHelp,
  Keyboard,
  KeyRound,
  Lightbulb,
  Lock,
  LogOut,
  MessageSquare,
  UserRound,
  X,
} from "lucide-react";
import { logout } from "../../api/auth.api";
import { getUploadUrl } from "../../api/upload.api";
import { useAuthStore } from "../../store/useAuthStore";
import { useNotificationStore } from "../../store/useNotificationStore";
import { requestNotificationPermission } from "../../utils/notifications";
import { IconSearch, getInitials } from "../ui/WaIcons";
import EditProfile from "./EditProfile";

const SETTINGS_ITEMS = [
  {
    id: "profile",
    label: "Profile",
    hint: "Name, profile picture, username",
    icon: UserRound,
  },
  {
    id: "account",
    label: "Account",
    hint: "Security notifications, account info",
    icon: KeyRound,
  },
  {
    id: "privacy",
    label: "Privacy",
    hint: "Blocked contacts, disappearing messages",
    icon: Lock,
  },
  {
    id: "agents",
    label: "Agents",
    hint: "Agents connected to this account",
    icon: Bot,
  },
  {
    id: "chats",
    label: "Chats",
    hint: "Theme, wallpaper, chat settings",
    icon: MessageSquare,
  },
  {
    id: "notifications",
    label: "Notifications",
    hint: "Messages, groups, sounds",
    icon: Bell,
  },
  {
    id: "shortcuts",
    label: "Keyboard shortcuts",
    hint: "Quick actions",
    icon: Keyboard,
  },
  {
    id: "help",
    label: "Help and feedback",
    hint: "Help center, contact us, privacy policy",
    icon: CircleHelp,
  },
];

function SettingsView() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const clearUser = useAuthStore((state) => state.clearUser);
  const permission = useNotificationStore((state) => state.permission);
  const setPermission = useNotificationStore((state) => state.setPermission);
  const [query, setQuery] = useState("");
  const [noticeOpen, setNoticeOpen] = useState(permission !== "granted");
  const [sectionId, setSectionId] = useState("profile");
  const [editingProfile, setEditingProfile] = useState(false);

  const name = user?.fullName || "Profile";
  const about = user?.about || "Hey there! I am using WhatsApp Clone.";
  const photo = user?.profileImage ? getUploadUrl(user.profileImage) : "";

  const items = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return SETTINGS_ITEMS;
    return SETTINGS_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(needle) ||
        item.hint.toLowerCase().includes(needle)
    );
  }, [query]);

  const section = SETTINGS_ITEMS.find((item) => item.id === sectionId) || SETTINGS_ITEMS[0];

  async function handleEnableNotifications() {
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === "granted") setNoticeOpen(false);
  }

  async function handleLogout() {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      clearUser();
      navigate("/login");
    }
  }

  if (editingProfile) {
    return (
      <div className="wa-settings">
        <aside className="wa-settings-list wa-settings-list--profile">
          <EditProfile onBack={() => setEditingProfile(false)} />
        </aside>
        <section className="wa-settings-detail" />
      </div>
    );
  }

  return (
    <div className="wa-settings">
      <aside className="wa-settings-list">
        <h1 className="wa-settings-name">{name}</h1>

        <div className="wa-settings-search">
          <div className="wa-search-bar">
            <span className="wa-search-icon" aria-hidden="true">
              <IconSearch />
            </span>
            <input
              className="wa-search-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search"
              aria-label="Search settings"
            />
          </div>
        </div>

        {noticeOpen && permission !== "granted" ? (
          <div className="wa-settings-notice">
            <button
              type="button"
              className="wa-settings-notice-close"
              aria-label="Dismiss"
              onClick={() => setNoticeOpen(false)}
            >
              <X size={18} strokeWidth={1.75} />
            </button>
            <div className="wa-settings-notice-icon" aria-hidden="true">
              <Lightbulb size={18} strokeWidth={1.75} />
            </div>
            <div>
              <strong>Choose your notifications</strong>
              <p>Get notifications for messages, groups or your status.</p>
              <button type="button" onClick={handleEnableNotifications}>
                Choose now
              </button>
            </div>
          </div>
        ) : null}

        <div className="wa-settings-profile">
          <div className="wa-settings-about">{about}</div>
          {photo ? (
            <img src={photo} alt="" className="wa-settings-photo" />
          ) : (
            <div className="wa-settings-photo" aria-hidden="true">
              {getInitials(name)}
            </div>
          )}
        </div>

        <div className="wa-settings-menu">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`wa-settings-item${sectionId === item.id ? " is-active" : ""}`}
                onClick={() => {
                  if (item.id === "profile") {
                    setEditingProfile(true);
                    return;
                  }
                  setSectionId(item.id);
                }}
              >
                <span className="wa-settings-item-icon">
                  <Icon size={20} strokeWidth={1.75} />
                </span>
                <span>
                  <strong>{item.label}</strong>
                  <small>{item.hint}</small>
                </span>
              </button>
            );
          })}

          <button type="button" className="wa-settings-logout" onClick={handleLogout}>
            <LogOut size={20} strokeWidth={1.75} />
            Log out
          </button>
        </div>
      </aside>

      <section className="wa-settings-detail">
        <h2>{section.label}</h2>
        <p>{section.hint}</p>
      </section>
    </div>
  );
}

export default SettingsView;
