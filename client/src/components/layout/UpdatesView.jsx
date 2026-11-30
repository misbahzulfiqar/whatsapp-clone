import { IconMenu, IconStatus } from "../ui/WaIcons";

function UpdatesView() {
  return (
    <div className="wa-mobile-page">
      <header className="wa-mobile-page-header">
        <h1>Updates</h1>
        <button type="button" className="wa-icon-btn" aria-label="Menu">
          <IconMenu />
        </button>
      </header>

      <section className="wa-updates-section">
        <h2>Status</h2>
        <button type="button" className="wa-chat-row">
          <span className="wa-chat-avatar wa-status-ring">
            <IconStatus width={22} height={22} />
          </span>
          <span className="wa-chat-main">
            <span className="wa-chat-top">
              <span className="wa-chat-name">My status</span>
            </span>
            <span className="wa-chat-bottom">
              <span className="wa-chat-preview">Tap to add status update</span>
            </span>
          </span>
        </button>
      </section>

      <section className="wa-updates-section">
        <h2>Channels</h2>
        <p className="wa-conversation-empty">
          Stay updated on topics that matter to you. Find channels to follow later.
        </p>
      </section>
    </div>
  );
}

export default UpdatesView;
