import { useMemo, useState } from "react";
import { AtSign, MessageCircle, Phone, RefreshCw, User, Video } from "lucide-react";
import { searchUsers } from "../../api/user.api";
import { createPrivateConversation } from "../../api/conversation.api";
import { IconBack, getInitials } from "../ui/WaIcons";

const STORAGE_KEY = "wa_local_contacts";

function loadContacts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveContactToStorage(contact) {
  const list = loadContacts();
  const next = [contact, ...list.filter((item) => item.id !== contact.id)];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, 50)));
}

function NewContactPanel({ onBack, onSelectConversation, onClose }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [syncToPhone, setSyncToPhone] = useState(false);
  const [savedContact, setSavedContact] = useState(null);
  const [actionError, setActionError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [callStarted, setCallStarted] = useState(false);

  const displayName = useMemo(() => {
    if (!savedContact) return "";
    return (
      [savedContact.firstName, savedContact.lastName].filter(Boolean).join(" ") ||
      savedContact.username ||
      savedContact.phone ||
      "Contact"
    );
  }, [savedContact]);

  function handleSubmit(e) {
    e.preventDefault();
    const contact = {
      id: `local-${Date.now()}`,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      username: username.trim(),
      phone: phone.trim(),
      syncToPhone,
      savedAt: new Date().toISOString(),
    };
    saveContactToStorage(contact);
    setSavedContact(contact);
    setActionError("");
    setCallStarted(false);
  }

  async function findRegisteredUser(contact) {
    const queries = [
      contact.phone,
      contact.username,
      [contact.firstName, contact.lastName].filter(Boolean).join(" "),
      contact.firstName,
    ].filter(Boolean);

    let lastError = null;

    for (const q of queries) {
      try {
        const res = await searchUsers(q);
        const users = res.data?.data || [];
        if (users.length === 0) continue;

        const lower = q.toLowerCase();
        const phoneDigits = q.replace(/\D/g, "");
        const match =
          users.find((u) => {
            const email = String(u.email || "").toLowerCase();
            const phone = String(u.phone || "").replace(/\D/g, "");
            const name = String(u.fullName || "").toLowerCase();
            return (
              email === lower ||
              name === lower ||
              name.includes(lower) ||
              (phoneDigits && phone.includes(phoneDigits))
            );
          }) || users[0];

        if (match) return { user: match, error: null };
      } catch (err) {
        lastError = err;
      }
    }

    return { user: null, error: lastError };
  }

  async function handleChat() {
    if (!savedContact) return;
    setActionError("");
    setActionLoading(true);
    try {
      const { user, error } = await findRegisteredUser(savedContact);
      if (!user) {
        if (error) {
          setActionError(
            error.response?.data?.message ||
              "Search failed. Check that the server is running and you are logged in."
          );
          return;
        }
        setActionError(
          "No other registered user matched this contact. You cannot start Chat with your own logged-in account — use a second account (or New chat search while logged in as someone else)."
        );
        return;
      }
      const res = await createPrivateConversation({ userId: user.id });
      const conversation = res.data?.data;
      if (conversation) {
        onSelectConversation?.(conversation);
        onClose?.();
      }
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to start chat");
    } finally {
      setActionLoading(false);
    }
  }

  function handleCall() {
    setCallStarted(true);
    setActionError("");
  }

  if (savedContact) {
    return (
      <div className="wa-subpanel" role="dialog" aria-label="Contact saved">
        <div className="wa-subpanel-header">
          <button
            type="button"
            className="wa-icon-btn"
            onClick={onBack}
            aria-label="Back"
          >
            <IconBack />
          </button>
          <h2>Contact info</h2>
        </div>

        <div className="wa-contact-saved">
          <div className="wa-contact-saved-status">Saved</div>

          <div className="wa-contact-saved-avatar" aria-hidden="true">
            {getInitials(displayName)}
          </div>

          <h3 className="wa-contact-saved-name">{displayName}</h3>

          {savedContact.phone ? (
            <p className="wa-contact-saved-meta">{savedContact.phone}</p>
          ) : null}
          {savedContact.username ? (
            <p className="wa-contact-saved-meta">
              {savedContact.username.includes("@")
                ? savedContact.username
                : `@${savedContact.username}`}
            </p>
          ) : null}

          <div className="wa-contact-actions">
            <button
              type="button"
              className="wa-contact-action"
              onClick={handleChat}
              disabled={actionLoading}
            >
              <span className="wa-contact-action-icon">
                <MessageCircle size={22} strokeWidth={1.75} />
              </span>
              <span>{actionLoading ? "Opening…" : "Chat"}</span>
            </button>

            <button
              type="button"
              className="wa-contact-action"
              onClick={handleCall}
            >
              <span className="wa-contact-action-icon">
                <Phone size={22} strokeWidth={1.75} />
              </span>
              <span>Call</span>
            </button>

            <button type="button" className="wa-contact-action" disabled>
              <span className="wa-contact-action-icon">
                <Video size={22} strokeWidth={1.75} />
              </span>
              <span>Video</span>
            </button>
          </div>

          {callStarted ? (
            <p className="wa-contact-note">
              Calling {displayName}… (voice/video calling UI coming later)
            </p>
          ) : null}

          {actionError ? <p className="wa-search-error">{actionError}</p> : null}

          <button type="button" className="wa-contact-save" onClick={onBack}>
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="wa-subpanel" role="dialog" aria-label="New contact">
      <div className="wa-subpanel-header">
        <button
          type="button"
          className="wa-icon-btn"
          onClick={onBack}
          aria-label="Back"
        >
          <IconBack />
        </button>
        <h2>New contact</h2>
      </div>

      <form className="wa-contact-form" onSubmit={handleSubmit}>
        <label className="wa-contact-field">
          <User size={20} strokeWidth={1.75} aria-hidden="true" />
          <input
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="First name"
            aria-label="First name"
          />
        </label>

        <label className="wa-contact-field wa-contact-field--indent">
          <span className="wa-contact-field-spacer" aria-hidden="true" />
          <input
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="Last name"
            aria-label="Last name"
          />
        </label>

        <label className="wa-contact-field">
          <AtSign size={20} strokeWidth={1.75} aria-hidden="true" />
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Email or username"
            aria-label="Email or username"
          />
        </label>

        <label className="wa-contact-field">
          <Phone size={20} strokeWidth={1.75} aria-hidden="true" />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone"
            aria-label="Phone"
          />
        </label>

        <div className="wa-contact-sync">
          <RefreshCw size={20} strokeWidth={1.75} aria-hidden="true" />
          <div className="wa-contact-sync-text">
            <strong>Sync contact to phone</strong>
            <span>This contact will be added to your phone&apos;s address book.</span>
          </div>
          <button
            type="button"
            className={`wa-toggle${syncToPhone ? " is-on" : ""}`}
            aria-pressed={syncToPhone}
            aria-label="Sync contact to phone"
            onClick={() => setSyncToPhone((v) => !v)}
          >
            <span className="wa-toggle-knob" />
          </button>
        </div>

        <button
          type="submit"
          className="wa-contact-save"
          disabled={!firstName.trim() && !phone.trim() && !username.trim()}
        >
          Save
        </button>
      </form>
    </div>
  );
}

export default NewContactPanel;
