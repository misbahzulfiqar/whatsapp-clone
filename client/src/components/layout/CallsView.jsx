import { IconCalls, IconMenu, IconPlus, IconSearch } from "../ui/WaIcons";
import { useNotificationStore } from "../../store/useNotificationStore";
import { requestNotificationPermission } from "../../utils/notifications";

function CallsView() {
  const permission = useNotificationStore((state) => state.permission);
  const setPermission = useNotificationStore((state) => state.setPermission);

  async function handleEnableNotifications() {
    const result = await requestNotificationPermission();
    setPermission(result);
  }

  return (
    <div className="wa-calls">
      <aside className="wa-calls-list">
        <div className="wa-calls-list-header wa-mobile-page-header">
          <h2>Calls</h2>
          <div className="wa-sidebar-actions">
            <button type="button" className="wa-icon-btn" aria-label="Search">
              <IconSearch />
            </button>
            <button type="button" className="wa-icon-btn" aria-label="Menu">
              <IconMenu />
            </button>
          </div>
        </div>

        <div className="wa-calls-quick">
          <button type="button" className="wa-calls-quick-item">
            <span>📞</span>
            Call
          </button>
          <button type="button" className="wa-calls-quick-item">
            <span>📅</span>
            Schedule
          </button>
          <button type="button" className="wa-calls-quick-item">
            <span>#</span>
            Keypad
          </button>
          <button type="button" className="wa-calls-quick-item is-warm">
            <span>
              <IconPlus width={18} height={18} />
            </span>
            Group
          </button>
        </div>

        <div className="wa-panel-search wa-calls-search-desktop">
          <div className="wa-search-bar">
            <span className="wa-search-icon" aria-hidden="true">
              <IconSearch width={18} height={18} />
            </span>
            <input
              className="wa-search-input"
              placeholder="Search name, number or @username"
              aria-label="Search calls"
            />
          </div>
        </div>

        {permission !== "granted" && (
          <div className="wa-calls-notify">
            <span>
              {permission === "denied"
                ? "Notifications are blocked in the browser."
                : "Notifications are off."}
            </span>
            {permission !== "denied" && (
              <button type="button" onClick={handleEnableNotifications}>
                Turn on
              </button>
            )}
          </div>
        )}

        <div className="wa-calls-section">Favorites</div>
        <button type="button" className="wa-panel-action">
          <span className="wa-panel-action-icon">
            <IconPlus />
          </span>
          <span>Add favorite</span>
        </button>

        <div className="wa-calls-section">Recent</div>
        <p className="wa-conversation-empty">
          No recent calls yet. Voice and video calling UI is ready for later.
        </p>

        <button type="button" className="wa-fab wa-fab--calls" aria-label="New call">
          <IconCalls />
        </button>
      </aside>

      <section className="wa-calls-empty-main">
        <div className="wa-empty-illustration" aria-hidden="true" />
        <h2>Voice and video calling</h2>
        <p>Share your screen, react with emoji and more, with up to 32 people.</p>
        <div className="wa-calls-actions">
          <button type="button" className="wa-calls-action is-primary">
            <span>
              <IconCalls width={22} height={22} />
            </span>
            Start call
          </button>
          <button type="button" className="wa-calls-action">
            <span>🔗</span>
            New call link
          </button>
          <button type="button" className="wa-calls-action">
            <span>#</span>
            Call a number
          </button>
        </div>
        <p className="wa-calls-footer">Your personal calls are end-to-end encrypted</p>
      </section>
    </div>
  );
}

export default CallsView;
