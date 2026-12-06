import {
  IconCalls,
  IconChannels,
  IconChats,
  IconCommunities,
  IconMedia,
  IconStatus,
  getInitials,
} from "../ui/WaIcons";
import { getUploadUrl } from "../../api/upload.api";
import { useAuthStore } from "../../store/useAuthStore";

function NavRail({
  activeView,
  onChangeView,
  unreadCount = 0,
  onOpenMedia,
}) {
  const user = useAuthStore((state) => state.user);

  const topItems = [
    { id: "chats", label: "Chats", icon: IconChats, badge: unreadCount },
    { id: "calls", label: "Calls", icon: IconCalls },
    { id: "status", label: "Status", icon: IconStatus, dot: true },
    { id: "channels", label: "Channels", icon: IconChannels },
    { id: "communities", label: "Communities", icon: IconCommunities },
  ];

  return (
    <nav className="wa-rail" aria-label="Main">
      <div className="wa-rail-top">
        {topItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`wa-rail-btn${activeView === item.id ? " is-active" : ""}`}
              aria-label={
                item.badge > 0
                  ? `${item.label}, ${item.badge} unread chats`
                  : item.label
              }
              title={item.label}
              onClick={() => onChangeView?.(item.id)}
            >
              <Icon />
              {item.badge > 0 ? (
                <span className="wa-rail-badge">
                  {item.badge > 99 ? "99+" : item.badge}
                </span>
              ) : null}
              {item.dot && !(item.badge > 0) ? (
                <span className="wa-rail-dot" aria-hidden="true" />
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="wa-rail-bottom">
        <button
          type="button"
          className="wa-rail-btn"
          aria-label="Media"
          title="Media"
          onClick={() => onOpenMedia?.()}
        >
          <IconMedia />
        </button>
        <button
          type="button"
          className={`wa-rail-avatar${activeView === "settings" ? " is-active" : ""}`}
          aria-label="Profile"
          title={user?.fullName || "Profile"}
          onClick={() => onChangeView?.("settings")}
        >
          {user?.profileImage ? (
            <img src={getUploadUrl(user.profileImage)} alt="" />
          ) : (
            getInitials(user?.fullName || user?.email || "U")
          )}
        </button>
      </div>
    </nav>
  );
}

export default NavRail;
