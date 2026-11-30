import {
  IconCalls,
  IconChats,
  IconCommunities,
  IconStatus,
} from "../ui/WaIcons";

function MobileBottomNav({ activeView, onChangeView, unreadCount = 0 }) {
  const items = [
    { id: "chats", label: "Chats", icon: IconChats, badge: unreadCount },
    { id: "updates", label: "Updates", icon: IconStatus, dot: true },
    { id: "communities", label: "Communities", icon: IconCommunities },
    { id: "calls", label: "Calls", icon: IconCalls },
  ];

  return (
    <nav className="wa-bottom-nav" aria-label="Primary">
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`wa-bottom-nav-item${active ? " is-active" : ""}`}
            onClick={() => onChangeView?.(item.id)}
          >
            <span className="wa-bottom-nav-icon">
              <Icon width={22} height={22} />
              {item.badge > 0 ? (
                <span className="wa-bottom-nav-badge">{item.badge}</span>
              ) : null}
              {item.dot && !item.badge ? (
                <span className="wa-bottom-nav-dot" />
              ) : null}
            </span>
            <span className="wa-bottom-nav-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default MobileBottomNav;
