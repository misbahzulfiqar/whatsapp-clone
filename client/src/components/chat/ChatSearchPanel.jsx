import { useMemo, useState } from "react";
import { CalendarSearch, Search, X } from "lucide-react";
import { IconClose } from "../ui/WaIcons";
import StatusTicks from "./StatusTicks";

function highlightMatch(text = "", query = "") {
  const value = String(text);
  const q = String(query).trim();
  if (!q) return value;

  const lower = value.toLowerCase();
  const needle = q.toLowerCase();
  const index = lower.indexOf(needle);
  if (index < 0) return value;

  return (
    <>
      {value.slice(0, index)}
      <mark className="wa-search-hit">{value.slice(index, index + needle.length)}</mark>
      {value.slice(index + needle.length)}
    </>
  );
}

function dayLabel(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Unknown";

  const now = new Date();
  const sameDay =
    date.toDateString() === now.toDateString();
  if (sameDay) return "Today";

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return date.toLocaleDateString(undefined, { weekday: "long" });
}

function ChatSearchPanel({ open, onClose, messages = [], onJumpToMessage }) {
  const [query, setQuery] = useState("");

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const hits = messages.filter(
      (msg) =>
        !msg.deletedForEveryone &&
        String(msg.text || "").toLowerCase().includes(q)
    );

    const map = new Map();
    for (const msg of hits) {
      const label = dayLabel(msg.createdAt);
      if (!map.has(label)) map.set(label, []);
      map.get(label).push(msg);
    }
    return [...map.entries()];
  }, [messages, query]);

  if (!open) return null;

  return (
    <aside className="wa-chat-search" aria-label="Search messages">
      <div className="wa-chat-search-header">
        <button
          type="button"
          className="wa-icon-btn"
          aria-label="Close search"
          onClick={() => {
            setQuery("");
            onClose?.();
          }}
        >
          <IconClose />
        </button>
        <h2>Search messages</h2>
      </div>

      <div className="wa-chat-search-bar-row">
        <button
          type="button"
          className="wa-icon-btn"
          aria-label="Search by date"
          title="Search by date"
        >
          <CalendarSearch size={20} strokeWidth={1.75} />
        </button>

        <div className="wa-search-bar wa-chat-search-input">
          <span className="wa-search-icon" aria-hidden="true">
            <Search size={18} strokeWidth={1.75} />
          </span>
          <input
            className="wa-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            autoFocus
            aria-label="Search in chat"
          />
          {query ? (
            <button
              type="button"
              className="wa-search-clear"
              aria-label="Clear"
              onClick={() => setQuery("")}
            >
              <X size={16} strokeWidth={2} />
            </button>
          ) : null}
        </div>
      </div>

      <div className="wa-chat-search-results">
        {!query.trim() ? (
          <p className="wa-conversation-empty">Search for messages in this chat</p>
        ) : grouped.length === 0 ? (
          <p className="wa-conversation-empty">No messages found</p>
        ) : (
          grouped.map(([label, items]) => (
            <div key={label} className="wa-chat-search-group">
              <div className="wa-chat-search-day">{label}</div>
              {items.map((msg) => (
                <button
                  key={msg.messageId || msg.tempId}
                  type="button"
                  className="wa-chat-search-hit"
                  onClick={() => onJumpToMessage?.(msg)}
                >
                  <span className="wa-chat-search-hit-ticks" aria-hidden="true">
                    {msg.from === "me" ? (
                      <span
                        className={`wa-ticks${
                          msg.status === "read" ? " is-read" : " is-delivered"
                        }`}
                      >
                        <StatusTicks status={msg.status === "sent" ? "sent" : msg.status || "delivered"} />
                      </span>
                    ) : null}
                  </span>
                  <span className="wa-chat-search-hit-text">
                    {highlightMatch(msg.text || "", query)}
                  </span>
                </button>
              ))}
            </div>
          ))
        )}
      </div>
    </aside>
  );
}

export default ChatSearchPanel;
