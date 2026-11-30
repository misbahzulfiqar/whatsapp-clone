import { IconCommunities, IconMenu, IconPlus } from "../ui/WaIcons";

function CommunitiesView() {
  return (
    <div className="wa-mobile-page">
      <header className="wa-mobile-page-header">
        <h1>Communities</h1>
        <button type="button" className="wa-icon-btn" aria-label="Menu">
          <IconMenu />
        </button>
      </header>

      <button type="button" className="wa-community-new">
        <span className="wa-community-new-icon">
          <IconCommunities width={22} height={22} />
          <span className="wa-community-plus">
            <IconPlus width={12} height={12} />
          </span>
        </span>
        <span>New community</span>
      </button>

      <div className="wa-community-card">
        <div className="wa-community-card-head">
          <span className="wa-chat-avatar">JC</span>
          <strong>Sample Community</strong>
        </div>
        <div className="wa-community-announce">
          <span className="wa-community-megaphone">📢</span>
          <div>
            <div className="wa-community-announce-top">
              <strong>Announcements</strong>
              <span>Today</span>
            </div>
            <p>Community announcements will appear here.</p>
          </div>
        </div>
        <button type="button" className="wa-community-view-all">
          › View all
        </button>
      </div>

      <p className="wa-conversation-empty">
        Create a community to organize related groups.
      </p>
    </div>
  );
}

export default CommunitiesView;
