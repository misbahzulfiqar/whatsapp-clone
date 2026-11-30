import { useState } from "react";
import {
  IconClose,
  IconFilter,
  IconSearch,
  IconSelect,
} from "../ui/WaIcons";

function MediaLibraryModal({ open, onClose }) {
  const [tab, setTab] = useState("media");
  const [showFilter, setShowFilter] = useState(false);
  const [sentBy, setSentBy] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  if (!open) return null;

  const subtitle =
    tab === "media"
      ? "Media from all chats"
      : tab === "docs"
        ? "Docs from all chats"
        : "Links from all chats";

  return (
    <div className="wa-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="wa-media-modal"
        role="dialog"
        aria-label="Media library"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="wa-media-header">
          <div className="wa-media-title">
            <h3>Media</h3>
            <p>{subtitle}</p>
          </div>

          <div className="wa-media-tabs">
            {[
              { id: "media", label: "Media" },
              { id: "docs", label: "Docs" },
              { id: "links", label: "Links" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={tab === item.id ? "is-active" : ""}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="wa-media-actions">
            <button type="button" className="wa-icon-btn" aria-label="Search">
              <IconSearch />
            </button>
            <button
              type="button"
              className="wa-icon-btn"
              aria-label="Filter"
              onClick={() => setShowFilter((v) => !v)}
            >
              <IconFilter />
            </button>
            <button type="button" className="wa-icon-btn" aria-label="Select">
              <IconSelect />
            </button>
            <button
              type="button"
              className="wa-icon-btn"
              aria-label="Close"
              onClick={onClose}
            >
              <IconClose />
            </button>

            {showFilter && (
              <div className="wa-media-filter">
                <h4>Sent by</h4>
                {[
                  { id: "all", label: "All" },
                  { id: "you", label: "You" },
                  { id: "others", label: "Others" },
                ].map((option) => (
                  <label key={option.id}>
                    <input
                      type="radio"
                      name="sentBy"
                      checked={sentBy === option.id}
                      onChange={() => setSentBy(option.id)}
                    />
                    {option.label}
                  </label>
                ))}
                <h4>Sort by</h4>
                {[
                  { id: "newest", label: "Newest" },
                  { id: "oldest", label: "Oldest" },
                ].map((option) => (
                  <label key={option.id}>
                    <input
                      type="radio"
                      name="sortBy"
                      checked={sortBy === option.id}
                      onChange={() => setSortBy(option.id)}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="wa-media-body">
          {tab === "media" && (
            <div className="wa-media-grid">
              {Array.from({ length: 15 }).map((_, index) => (
                <div key={index} className="wa-media-tile">
                  <span>Chat media</span>
                </div>
              ))}
            </div>
          )}

          {tab === "docs" && (
            <table className="wa-media-table">
              <thead>
                <tr>
                  <th>Doc</th>
                  <th>Caption</th>
                  <th>Sent by</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>No documents yet</strong>
                    <div style={{ color: "#8696a0", fontSize: 12 }}>
                      Shared files will appear here
                    </div>
                  </td>
                  <td style={{ color: "#8696a0" }}>No caption</td>
                  <td style={{ color: "#8696a0" }}>—</td>
                </tr>
              </tbody>
            </table>
          )}

          {tab === "links" && (
            <table className="wa-media-table">
              <thead>
                <tr>
                  <th>Link</th>
                  <th>Message</th>
                  <th>Sent by</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>No links yet</strong>
                    <div style={{ color: "#8696a0", fontSize: 12 }}>
                      Shared links will appear here
                    </div>
                  </td>
                  <td style={{ color: "#8696a0" }}>—</td>
                  <td style={{ color: "#8696a0" }}>—</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export default MediaLibraryModal;
