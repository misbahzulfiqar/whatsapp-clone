import { useEffect, useState } from "react";
import {
  addGroupMember,
  demoteGroupAdmin,
  getGroupDetails,
  promoteGroupAdmin,
  removeGroupMember,
} from "../../api/group.api";
import { searchUsers } from "../../api/user.api";

function GroupAdminPanel({ groupId, canManage }) {
  const [details, setDetails] = useState(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");

  async function loadDetails() {
    try {
      const res = await getGroupDetails(groupId);
      setDetails(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load group");
    }
  }

  useEffect(() => {
    if (groupId) loadDetails();
  }, [groupId]);

  async function handleSearch(e) {
    const value = e.target.value;
    setQuery(value);
    if (!value.trim()) {
      setResults([]);
      return;
    }
    const res = await searchUsers(value.trim());
    setResults(res.data?.data || []);
  }

  async function handleAdd(userId) {
    await addGroupMember(groupId, userId);
    setQuery("");
    setResults([]);
    loadDetails();
  }

  async function handleRemove(userId) {
    await removeGroupMember(groupId, userId);
    loadDetails();
  }

  async function handlePromote(userId) {
    await promoteGroupAdmin(groupId, userId);
    loadDetails();
  }

  async function handleDemote(userId) {
    await demoteGroupAdmin(groupId, userId);
    loadDetails();
  }

  if (!details) return <p>Loading group...</p>;

  return (
    <div style={{ marginTop: "16px", borderTop: "1px solid #ddd", paddingTop: "12px" }}>
      <h3>Group Admin</h3>
      <p>Creator: {details.createdBy?.fullName}</p>
      {error && <p style={{ color: "red" }}>{error}</p>}

      <h4>Members</h4>
      <ul>
        {details.members.map((member) => (
          <li key={member.id}>
            {member.fullName}
            {member.isCreator ? " (creator)" : ""}
            {member.isAdmin ? " (admin)" : ""}

            {canManage && !member.isCreator && (
              <>
                {" "}
                <button type="button" onClick={() => handleRemove(member.id)}>
                  Remove
                </button>
                {member.isAdmin ? (
                  <button type="button" onClick={() => handleDemote(member.id)}>
                    Demote
                  </button>
                ) : (
                  <button type="button" onClick={() => handlePromote(member.id)}>
                    Promote
                  </button>
                )}
              </>
            )}
          </li>
        ))}
      </ul>

      {canManage && (
        <>
          <h4>Add member</h4>
          <input
            value={query}
            onChange={handleSearch}
            placeholder="Search user..."
          />
          <ul>
            {results.map((user) => (
              <li key={user.id}>
                {user.fullName}{" "}
                <button type="button" onClick={() => handleAdd(user.id)}>
                  Add
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default GroupAdminPanel;