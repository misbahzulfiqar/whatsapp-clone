import { useEffect, useState } from "react";
import { LayoutGrid, UserPlus, Users, UsersRound } from "lucide-react";
import { searchUsers } from "../../api/user.api";
import { getUploadUrl } from "../../api/upload.api";
import { createPrivateConversation } from "../../api/conversation.api";
import { IconBack, IconSearch, getInitials } from "../ui/WaIcons";
import { useAuthStore } from "../../store/useAuthStore";
import AddGroupMembersPanel from "../group/AddGroupMembersPanel";
import NewContactPanel from "./NewContactPanel";
import NewCommunityPanel from "./NewCommunityPanel";

function NewChatPanel({ open, onClose, onSelectConversation }) {
  const currentUser = useAuthStore((state) => state.user);
  const [view, setView] = useState("main"); // main | group | contact | community
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) {
      setView("main");
      setQuery("");
      setUsers([]);
      setError("");
    }
  }, [open]);

  useEffect(() => {
    if (!open || view !== "main") return;
    const value = query.trim();
    if (!value) {
      setUsers([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError("");
        const res = await searchUsers(value);
        setUsers(res.data?.data || []);
      } catch (err) {
        setError(err.response?.data?.message || "Search failed");
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, open, view]);

  if (!open) return null;

  async function handleSelectUser(user) {
    try {
      const res = await createPrivateConversation({ userId: user.id });
      const conversation = res.data?.data;
      if (conversation) {
        onSelectConversation?.(conversation);
        onClose?.();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to open chat");
    }
  }

  function handleGroupCreated(conversation) {
    onSelectConversation?.(conversation);
    onClose?.();
  }

  if (view === "group") {
    return (
      <AddGroupMembersPanel
        onBack={() => setView("main")}
        onCreated={handleGroupCreated}
      />
    );
  }

  if (view === "contact") {
    return (
      <NewContactPanel
        onBack={() => setView("main")}
        onSelectConversation={onSelectConversation}
        onClose={onClose}
      />
    );
  }

  if (view === "community") {
    return <NewCommunityPanel onBack={() => setView("main")} />;
  }

  return (
    <div className="wa-panel wa-panel--light" role="dialog" aria-label="New chat">
      <div className="wa-panel-header wa-panel-header--light">
        <button
          type="button"
          className="wa-icon-btn"
          onClick={onClose}
          aria-label="Back"
        >
          <IconBack />
        </button>
        <h2>New chat</h2>
        <button
          type="button"
          className="wa-icon-btn wa-panel-header-end"
          aria-label="More options"
          title="More"
        >
          <LayoutGrid size={20} strokeWidth={1.75} />
        </button>
      </div>

      <div className="wa-panel-search">
        <div className="wa-search-bar">
          <span className="wa-search-icon" aria-hidden="true">
            <IconSearch width={18} height={18} />
          </span>
          <input
            className="wa-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, number or @username"
            aria-label="Search contacts"
          />
        </div>
      </div>

      <button
        type="button"
        className="wa-panel-action"
        onClick={() => setView("group")}
      >
        <span className="wa-panel-action-icon">
          <Users size={22} strokeWidth={1.75} />
        </span>
        <span>New group</span>
      </button>

      <button
        type="button"
        className="wa-panel-action"
        onClick={() => setView("contact")}
      >
        <span className="wa-panel-action-icon">
          <UserPlus size={22} strokeWidth={1.75} />
        </span>
        <span>New contact</span>
      </button>

      <button
        type="button"
        className="wa-panel-action"
        onClick={() => setView("community")}
      >
        <span className="wa-panel-action-icon">
          <UsersRound size={22} strokeWidth={1.75} />
        </span>
        <span>New community</span>
      </button>

      <div className="wa-panel-list">
        {currentUser && (
          <button
            type="button"
            className="wa-chat-row"
            onClick={() =>
              handleSelectUser({
                id: currentUser.id,
                fullName: `${currentUser.fullName} (You)`,
              })
            }
          >
            <span className="wa-chat-avatar">
              {currentUser.profileImage ? (
                <img src={getUploadUrl(currentUser.profileImage)} alt="" />
              ) : (
                getInitials(currentUser.fullName)
              )}
            </span>
            <span className="wa-chat-main">
              <span className="wa-chat-top">
                <span className="wa-chat-name">
                  {currentUser.fullName} (You)
                </span>
              </span>
              <span className="wa-chat-bottom">
                <span className="wa-chat-preview">Message yourself</span>
              </span>
            </span>
          </button>
        )}

        {loading && <p className="wa-conversation-empty">Searching…</p>}
        {error && <p className="wa-conversation-empty">{error}</p>}

        {users
          .filter((user) => String(user.id) !== String(currentUser?.id))
          .map((user) => (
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
                  <span className="wa-chat-name">{user.fullName}</span>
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
    </div>
  );
}

export default NewChatPanel;
