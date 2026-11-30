import { IconBack, IconCommunities } from "../ui/WaIcons";

function NewCommunityPanel({ onBack }) {
  return (
    <div className="wa-subpanel" role="dialog" aria-label="New community">
      <div className="wa-subpanel-header">
        <button
          type="button"
          className="wa-icon-btn"
          onClick={onBack}
          aria-label="Back"
        >
          <IconBack />
        </button>
        <h2>New community</h2>
      </div>

      <div className="wa-community-intro">
        <div className="wa-community-hero" aria-hidden="true">
          <div className="wa-community-hero-card">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="wa-community-hero-badge">
            <IconCommunities width={18} height={18} />
          </div>
        </div>

        <h3>Create a new community</h3>
        <p>
          Bring together a neighborhood, school or more. Create topic-based
          groups for members, and easily send them admin announcements.
        </p>
        <button type="button" className="wa-community-link">
          See example communities
        </button>

        <button
          type="button"
          className="wa-community-cta"
          onClick={() => {
            /* UI flow only for now — no community API yet */
          }}
        >
          Get started
        </button>
      </div>
    </div>
  );
}

export default NewCommunityPanel;
