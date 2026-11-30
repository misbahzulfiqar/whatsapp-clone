import { useEffect, useMemo, useState } from "react";
import { createGroupConversation } from "../../api/conversation.api";
import { searchUsers } from "../../api/user.api";
import { socket } from "../../socket/socket";
import { IconBack, IconSearch, getInitials } from "../ui/WaIcons";

function AddGroupMembersPanel({ onBack, onCreated }) {
  const [step, setStep] = useState("members"); // members | details
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [groupName, setGroupName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const value = query.trim();
    if (!value) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await searchUsers(value);
        setResults(res.data?.data || []);
      } catch (err) {
        console.error(err);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const user of results) {
      const letter = (user.fullName || "?").trim().charAt(0).toUpperCase();
      const key = /[A-Z]/.test(letter) ? letter : "#";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(user);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [results]);

  function toggleMember(user) {
    setSelectedMembers((prev) => {
      const exists = prev.some((member) => member.id === user.id);
      if (exists) return prev.filter((member) => member.id !== user.id);
      return [...prev, user];
    });
  }

  function handleBack() {
    if (step === "details") {
      setStep("members");
      return;
    }
    onBack?.();
  }

  async function handleCreate() {
    setError("");
    if (!groupName.trim()) {
      setError("Enter a group name");
      return;
    }

    try {
      setLoading(true);
      const res = await createGroupConversation({
        groupName: groupName.trim(),
        memberIds: selectedMembers.map((member) => member.id),
      });
      const conversation = res.data.data;
      socket.emit("join_group", { roomId: conversation.id });
      onCreated?.(conversation);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create group");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="wa-subpanel" role="dialog" aria-label="Add group members">
      <div className="wa-subpanel-header">
        <button
          type="button"
          className="wa-icon-btn"
          onClick={handleBack}
          aria-label="Back"
        >
          <IconBack />
        </button>
        <div className="wa-subpanel-title-wrap">
          <h2>{step === "members" ? "Add group members" : "New group"}</h2>
          {step === "members" && selectedMembers.length > 0 ? (
            <p>{selectedMembers.length} selected</p>
          ) : null}
        </div>
        {step === "members" ? (
          <button
            type="button"
            className="wa-subpanel-next"
            disabled={selectedMembers.length === 0}
            onClick={() => setStep("details")}
          >
            Next
          </button>
        ) : null}
      </div>

      {step === "members" ? (
        <>
          <div className="wa-panel-search wa-panel-search--underline">
            <div className="wa-search-bar wa-search-bar--underline">
              <span className="wa-search-icon" aria-hidden="true">
                <IconSearch width={18} height={18} />
              </span>
              <input
                className="wa-search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, number or @username"
                aria-label="Search members"
              />
            </div>
          </div>

          {selectedMembers.length > 0 ? (
            <div className="wa-member-chips">
              {selectedMembers.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  className="wa-member-chip"
                  onClick={() => toggleMember(member)}
                  title="Remove"
                >
                  <span className="wa-chat-avatar wa-chat-avatar--sm">
                    {getInitials(member.fullName)}
                  </span>
                  <span>{member.fullName.split(" ")[0]}</span>
                  <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          ) : null}

          <div className="wa-panel-list">
            {!query.trim() ? (
              <p className="wa-conversation-empty">
                Search for people to add to the group.
              </p>
            ) : null}

            {grouped.map(([letter, users]) => (
              <div key={letter} className="wa-alpha-section">
                <div className="wa-alpha-label">{letter}</div>
                {users.map((user) => {
                  const selected = selectedMembers.some((m) => m.id === user.id);
                  return (
                    <button
                      key={user.id}
                      type="button"
                      className={`wa-chat-row${selected ? " is-selected" : ""}`}
                      onClick={() => toggleMember(user)}
                    >
                      <span className="wa-chat-avatar">
                        {getInitials(user.fullName)}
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
                      {selected ? (
                        <span className="wa-check-dot" aria-hidden="true">
                          ✓
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="wa-group-details">
          <label className="wa-group-name-field">
            <span>Group name</span>
            <input
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group subject"
              maxLength={100}
              autoFocus
            />
          </label>

          <p className="wa-group-members-summary">
            Participants: {selectedMembers.map((m) => m.fullName).join(", ")}
          </p>

          {error ? <p className="wa-search-error">{error}</p> : null}

          <button
            type="button"
            className="wa-community-cta"
            disabled={loading}
            onClick={handleCreate}
          >
            {loading ? "Creating…" : "Create group"}
          </button>
        </div>
      )}
    </div>
  );
}

export default AddGroupMembersPanel;
