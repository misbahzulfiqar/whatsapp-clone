import { useEffect, useState } from "react";
import { searchUsers } from "../../api/user.api";
import {
  createPrivateConversation,
  searchConversations,
  listConversations,
} from "../../api/conversation.api";
import { searchMessages } from "../../api/message.api";
import { getUploadUrl } from "../../api/upload.api";
import { getInitials } from "../ui/WaIcons";
import { ChatPreview } from "../conversation/ConversationList";

function highlightMatch(text = "", query = "") {
  const value = String(text);
  const q = String(query).trim();
  if (!q) return value;

  const lower = value.toLowerCase();
  const needle = q.toLowerCase();
  const index = lower.indexOf(needle);
  if (index < 0) return value;

  const before = value.slice(0, index);
  const match = value.slice(index, index + needle.length);
  const after = value.slice(index + needle.length);

  return (
    <>
      {before}
      <mark className="wa-search-hit">{match}</mark>
      {after}
    </>
  );
}

function formatTime(dateValue) {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function SearchPanel({
  onSelectConversation,
  filter = "all",
  onFilterChange,
  unreadCount = 0,
  groupCount = 0,
}) {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const value = query.trim();

    if (!value) {
      setUsers([]);
      setConversations([]);
      setMessages([]);
      setError("");
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError("");

        const [usersRes, conversationsRes, messagesRes] = await Promise.all([
          searchUsers(value),
          searchConversations(value),
          searchMessages(value),
        ]);

        setUsers(usersRes.data?.data || []);
        setConversations(conversationsRes.data?.data || []);
        setMessages(messagesRes.data?.data || []);
      } catch (err) {
        console.error("Search failed:", err);
        setError(err.response?.data?.message || "Search failed");
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  async function handleSelectUser(user) {
    try {
      const res = await createPrivateConversation({ userId: user.id });
      const conversation = res.data?.data;
      if (conversation) {
        onSelectConversation?.(conversation);
        setQuery("");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to open chat");
    }
  }

  function handleSelectConversation(conversation) {
    onSelectConversation?.(conversation);
    setQuery("");
  }

  async function handleSelectMessage(message) {
    try {
      const existing = conversations.find(
        (c) => String(c.id) === String(message.conversationId)
      );

      if (existing) {
        onSelectConversation?.(existing);
        setQuery("");
        return;
      }

      const res = await listConversations();
      const all = res.data?.data || [];
      const found = all.find(
        (c) => String(c.id) === String(message.conversationId)
      );

      if (found) {
        onSelectConversation?.(found);
        setQuery("");
        return;
      }

      setError("Conversation not found");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to open message");
    }
  }

  const hasQuery = query.trim().length > 0;
  const hasResults =
    users.length > 0 || conversations.length > 0 || messages.length > 0;
  const q = query.trim();

  const chips = [
    { id: "all", label: "All" },
    {
      id: "unread",
      label: unreadCount > 0 ? `Unread ${unreadCount}` : "Unread",
    },
    { id: "favorites", label: "Favorites" },
    {
      id: "groups",
      label: groupCount > 0 ? `Groups ${groupCount}` : "Groups",
    },
  ];

  return (
    <div className={`wa-search${hasQuery ? " has-query" : ""}`}>
      <div className="wa-search-bar">
        <span className="wa-search-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
            <path
              d="M20 20l-3.5-3.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </span>

        <input
          className="wa-search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            filter === "favorites"
              ? "Search favorite chats"
              : "Search or start a new chat"
          }
          aria-label="Search chats"
        />

        {query ? (
          <button
            type="button"
            className="wa-search-clear"
            onClick={() => setQuery("")}
            aria-label="Clear search"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        ) : null}
      </div>

      <div className="wa-filter-row">
        {chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            className={`wa-filter-chip${filter === chip.id ? " is-active" : ""}`}
            onClick={() => onFilterChange?.(chip.id)}
          >
            {chip.label}
          </button>
        ))}

        <button
          type="button"
          className={`wa-filter-plus${filter === "archived" ? " is-active" : ""}`}
          aria-label="Archived chats"
          title="Archived"
          onClick={() =>
            onFilterChange?.(filter === "archived" ? "all" : "archived")
          }
        >
          +
        </button>
      </div>

      {loading && <p className="wa-search-meta">Searching...</p>}
      {error && <p className="wa-search-error">{error}</p>}

      {hasQuery && !loading && (
        <div className="wa-search-results">
          {!hasResults && <p className="wa-search-meta">No results</p>}

          {conversations.length > 0 && (
            <div className="wa-search-section">
              <div className="wa-search-section-title">Chats</div>
              {conversations.map((conversation) => {
                const title =
                  conversation.type === "group"
                    ? conversation.groupName
                    : conversation.participant?.fullName || "Private chat";
                return (
                  <button
                    key={conversation.id}
                    type="button"
                    className="wa-chat-row"
                    onClick={() => handleSelectConversation(conversation)}
                  >
                    <span
                      className={`wa-chat-avatar${
                        conversation.type === "group" ? " wa-chat-avatar--group" : ""
                      }`}
                    >
                      {conversation.participant?.profileImage ? (
                        <img
                          src={getUploadUrl(conversation.participant.profileImage)}
                          alt=""
                        />
                      ) : (
                        getInitials(title)
                      )}
                    </span>
                    <span className="wa-chat-main">
                      <span className="wa-chat-top">
                        <span className="wa-chat-name">
                          {highlightMatch(title, q)}
                        </span>
                        <span className="wa-chat-time">
                          {formatTime(conversation.lastActivity)}
                        </span>
                      </span>
                      <span className="wa-chat-bottom">
                        <ChatPreview
                          conversation={conversation}
                          emptyLabel="No messages"
                        />
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {users.length > 0 && (
            <div className="wa-search-section">
              <div className="wa-search-section-title">Contacts</div>
              {users.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  className="wa-chat-row"
                  onClick={() => handleSelectUser(user)}
                >
                  <span className="wa-chat-avatar">
                    {user.profileImage ? (
                      <img src={getUploadUrl(user.profileImage)} alt="" />
                    ) : (
                      getInitials(user.fullName)
                    )}
                  </span>
                  <span className="wa-chat-main">
                    <span className="wa-chat-top">
                      <span className="wa-chat-name">
                        {highlightMatch(user.fullName, q)}
                      </span>
                    </span>
                    <span className="wa-chat-bottom">
                      <span className="wa-chat-preview">
                        {user.phone || user.email || "Contact"}
                      </span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}

          {messages.length > 0 && (
            <div className="wa-search-section">
              <div className="wa-search-section-title">Messages</div>
              {messages.map((message) => (
                <button
                  key={message.messageId}
                  type="button"
                  className="wa-chat-row"
                  onClick={() => handleSelectMessage(message)}
                >
                  <span className="wa-chat-avatar">
                    {getInitials(message.conversationTitle || "M")}
                  </span>
                  <span className="wa-chat-main">
                    <span className="wa-chat-top">
                      <span className="wa-chat-name">
                        {highlightMatch(message.conversationTitle || "Chat", q)}
                      </span>
                      <span className="wa-chat-time">
                        {formatTime(message.createdAt)}
                      </span>
                    </span>
                    <span className="wa-chat-bottom">
                      <span className="wa-chat-preview">
                        {highlightMatch(message.text || "", q)}
                      </span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default SearchPanel;
