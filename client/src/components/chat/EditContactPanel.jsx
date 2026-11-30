import { useEffect, useState } from "react";
import { AtSign, Check, Phone, RefreshCw, Trash2, User } from "lucide-react";
import { IconBack } from "../ui/WaIcons";

function splitName(fullName = "") {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "", lastName: "" };
  if (parts.length === 1) return { firstName: parts[0], lastName: "" };
  return {
    firstName: parts.slice(0, -1).join(" "),
    lastName: parts[parts.length - 1],
  };
}

function EditContactPanel({ open, contact, onBack, onSave, onDelete }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [syncToPhone, setSyncToPhone] = useState(true);

  useEffect(() => {
    if (!open) return;
    const split = splitName(contact?.fullName);
    setFirstName(split.firstName);
    setLastName(split.lastName);
    setUsername(contact?.email?.includes("@") ? contact.email : "");
    setPhone(String(contact?.phone || "").replace(/^\+92\s?/, ""));
    setSyncToPhone(true);
  }, [open, contact]);

  if (!open) return null;

  function handleSave() {
    const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
    onSave?.({
      ...contact,
      fullName: fullName || contact?.fullName || "Contact",
      email: username.trim() || contact?.email || "",
      phone: phone.trim()
        ? phone.trim().startsWith("+")
          ? phone.trim()
          : `+92 ${phone.trim()}`
        : contact?.phone || "",
    });
  }

  return (
    <div className="wa-edit-contact" role="dialog" aria-label="Edit contact">
      <div className="wa-edit-contact-header">
        <button
          type="button"
          className="wa-icon-btn"
          aria-label="Back"
          onClick={onBack}
        >
          <IconBack />
        </button>
        <h2>Edit contact</h2>
        <button
          type="button"
          className="wa-icon-btn"
          aria-label="Delete contact"
          onClick={onDelete}
        >
          <Trash2 size={20} strokeWidth={1.75} />
        </button>
      </div>

      <div className="wa-edit-contact-body">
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
            placeholder="Username"
            aria-label="Username"
          />
        </label>

        <div className="wa-edit-phone-block">
          <Phone size={20} strokeWidth={1.75} aria-hidden="true" />
          <div className="wa-edit-phone-fields">
            <div className="wa-edit-phone-country">
              <span className="wa-edit-flag" aria-hidden="true">
                🇵🇰
              </span>
              <span>PK +92</span>
              <span aria-hidden="true">▾</span>
            </div>
            <div className="wa-edit-phone-number">
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone"
                aria-label="Phone number"
              />
              {phone.trim() ? (
                <span className="wa-edit-phone-ok" aria-hidden="true">
                  ✓
                </span>
              ) : null}
            </div>
            <p className="wa-edit-phone-hint">This phone number is on WhatsApp.</p>
          </div>
        </div>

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
      </div>

      <button
        type="button"
        className="wa-edit-contact-save"
        aria-label="Save contact"
        onClick={handleSave}
      >
        <Check size={26} strokeWidth={2.25} />
      </button>
    </div>
  );
}

export default EditContactPanel;
