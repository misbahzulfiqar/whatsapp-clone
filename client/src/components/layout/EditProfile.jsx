import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, Check, Copy, Pencil, Phone, Smile, Trash2, X } from "lucide-react";
import { updateProfile } from "../../api/user.api";
import { getUploadUrl, uploadFile } from "../../api/upload.api";
import { useAuthStore } from "../../store/useAuthStore";
import { getInitials } from "../ui/WaIcons";

const NAME_LIMIT = 25;
const ABOUT_LIMIT = 139;

const ABOUT_PRESETS = [
  { emoji: "🟢", text: "Free to chat" },
  { emoji: "🗓️", text: "Slow to respond" },
  { emoji: "😊", text: "Hanging with friends" },
  { emoji: "✈️", text: "Traveling" },
  { emoji: "🔥", text: "Excited!" },
];

const QUICK_EMOJIS = ["😀", "😂", "❤️", "🙏", "🔥", "✨", "👍", "😎"];

function formatPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.startsWith("92") && digits.length >= 12) {
    return `+92 ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }
  if (!digits) return "";
  return String(phone).trim().startsWith("+") ? `+${digits}` : String(phone).trim();
}

function scheduleKey(userId) {
  return `wa-about-schedule:${userId || "me"}`;
}

function readSchedule(userId) {
  try {
    const saved = JSON.parse(localStorage.getItem(scheduleKey(userId)) || "null");
    if (saved?.mode === "custom" && saved.date && saved.time) return saved;
  } catch {
    /* ignore broken local data */
  }
  return { mode: "until", date: "", time: "" };
}

function todayValue() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function timeValue() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function EditProfile({ onBack }) {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [aboutDraft, setAboutDraft] = useState(user?.about || "");
  const [emojiFor, setEmojiFor] = useState(null);
  const [nameEditing, setNameEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(user?.fullName || "");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [schedule, setSchedule] = useState(() => readSchedule(user?.id));
  const [draftSchedule, setDraftSchedule] = useState(() => readSchedule(user?.id));
  const photoInputRef = useRef(null);

  const name = user?.fullName || "";
  const about = user?.about || "";
  const phone = formatPhone(user?.phone);
  const photo = user?.profileImage ? getUploadUrl(user.profileImage) : "";

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  async function saveProfile(payload) {
    setSaving(true);
    try {
      const res = await updateProfile(payload);
      if (res.data?.data) setUser(res.data.data);
      return true;
    } catch (error) {
      setToast(error.response?.data?.message || "Could not save profile");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveName() {
    const next = nameDraft.trim();
    if (!next || next.length > NAME_LIMIT) return;
    const ok = await saveProfile({ fullName: next });
    if (ok) setNameEditing(false);
  }

  async function saveAbout() {
    const ok = await saveProfile({ about: aboutDraft.slice(0, ABOUT_LIMIT) });
    if (!ok) return;
    const next = {
      mode: draftSchedule.mode,
      date: draftSchedule.mode === "custom" ? draftSchedule.date : "",
      time: draftSchedule.mode === "custom" ? draftSchedule.time : "",
    };
    localStorage.setItem(scheduleKey(user?.id), JSON.stringify(next));
    setSchedule(next);
    setAboutOpen(false);
    setEmojiFor(null);
  }

  async function changePhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setToast("Choose an image");
      return;
    }

    setSaving(true);
    try {
      const uploaded = await uploadFile(file);
      const url = uploaded.data?.data?.url;
      if (!url) {
        setToast("Could not upload photo");
        return;
      }
      const ok = await saveProfile({ profileImage: url });
      if (ok) setToast("Profile photo updated");
    } catch (error) {
      setToast(error.response?.data?.message || "Could not upload photo");
    } finally {
      setSaving(false);
    }
  }

  async function copyPhone() {
    if (!phone) return;
    try {
      await navigator.clipboard.writeText(phone);
      setToast("Phone number copied");
    } catch {
      setToast("Could not copy phone number");
    }
  }

  function insertEmoji(emoji) {
    if (emojiFor === "name") {
      setNameDraft((value) => (value + emoji).slice(0, NAME_LIMIT));
    } else {
      setAboutDraft((value) => (value + emoji).slice(0, ABOUT_LIMIT));
    }
    setEmojiFor(null);
  }

  const aboutNote =
    schedule.mode === "custom" && schedule.date
      ? `Until ${schedule.date}${schedule.time ? ` ${schedule.time}` : ""}`
      : "Until I change it";

  return (
    <div className="wa-edit-profile">
      <header className="wa-edit-profile-header">
        <button type="button" className="wa-icon-btn" aria-label="Back" onClick={onBack}>
          <ArrowLeft size={22} strokeWidth={1.75} />
        </button>
        <h1>Edit profile</h1>
      </header>

      <button
        type="button"
        className="wa-edit-profile-photo"
        aria-label="Change profile photo"
        onClick={() => photoInputRef.current?.click()}
        disabled={saving}
      >
        {photo ? (
          <img src={photo} alt="" />
        ) : (
          <span>{getInitials(name || "U")}</span>
        )}
        <span className="wa-edit-profile-camera" aria-hidden="true">
          <Camera size={28} strokeWidth={1.75} />
        </span>
        <input
          ref={photoInputRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          hidden
          onChange={changePhoto}
        />
      </button>

      <section className="wa-edit-field">
        <h2>About</h2>
        <div className="wa-edit-field-row">
          <p>{about || "Add about"}</p>
          <button
            type="button"
            aria-label="Edit about"
            onClick={() => {
              setAboutDraft(about);
              setDraftSchedule({
                ...schedule,
                date: schedule.date || todayValue(),
                time: schedule.time || timeValue(),
              });
              setAboutOpen(true);
            }}
          >
            <Pencil size={18} strokeWidth={1.75} />
          </button>
        </div>
        <small>{aboutNote}</small>
      </section>

      <section className="wa-edit-field">
        <h2>Name</h2>
        {nameEditing ? (
          <div className="wa-edit-name">
            <input
              value={nameDraft}
              maxLength={NAME_LIMIT}
              autoFocus
              onChange={(event) => setNameDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") saveName();
              }}
            />
            <span>{NAME_LIMIT - nameDraft.length}</span>
            <button type="button" aria-label="Emoji" onClick={() => setEmojiFor("name")}>
              <Smile size={20} strokeWidth={1.75} />
            </button>
            <button type="button" aria-label="Save name" onClick={saveName} disabled={saving}>
              <Check size={20} strokeWidth={2} />
            </button>
          </div>
        ) : (
          <div className="wa-edit-field-row">
            <p>{name}</p>
            <button
              type="button"
              aria-label="Edit name"
              onClick={() => {
                setNameDraft(name);
                setNameEditing(true);
              }}
            >
              <Pencil size={18} strokeWidth={1.75} />
            </button>
          </div>
        )}
      </section>

      <section className="wa-edit-field">
        <h2>Phone</h2>
        <div className="wa-edit-field-row">
          <p className="wa-edit-phone">
            <Phone size={18} strokeWidth={1.75} />
            {phone || "No phone number"}
          </p>
          <button type="button" aria-label="Copy phone number" onClick={copyPhone}>
            <Copy size={18} strokeWidth={1.75} />
          </button>
        </div>
      </section>

      {emojiFor ? (
        <div className="wa-edit-emoji-bar">
          {QUICK_EMOJIS.map((emoji) => (
            <button key={emoji} type="button" onClick={() => insertEmoji(emoji)}>
              {emoji}
            </button>
          ))}
        </div>
      ) : null}

      {aboutOpen ? (
        <div className="wa-about-backdrop" onClick={() => setAboutOpen(false)}>
          <div
            className="wa-about-dialog"
            role="dialog"
            aria-label="About"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <button type="button" aria-label="Close" onClick={() => setAboutOpen(false)}>
                <X size={20} strokeWidth={1.75} />
              </button>
              <h2>About</h2>
            </header>

            <div className="wa-about-input">
              <button type="button" aria-label="Emoji" onClick={() => setEmojiFor("about")}>
                <Smile size={20} strokeWidth={1.75} />
              </button>
              <textarea
                value={aboutDraft}
                maxLength={ABOUT_LIMIT}
                placeholder="What's happening?"
                onChange={(event) => setAboutDraft(event.target.value)}
              />
              <span className={aboutDraft.length >= ABOUT_LIMIT ? "is-limit" : ""}>
                {aboutDraft.length}/{ABOUT_LIMIT}
              </span>
            </div>

            <p className="wa-about-visible">
              <LockIcon /> Visible in chats to: <strong>My contacts</strong>
            </p>

            <label className="wa-about-duration">
              Duration
              <select
                value={draftSchedule.mode}
                onChange={(event) =>
                  setDraftSchedule((current) => ({
                    ...current,
                    mode: event.target.value,
                    date: current.date || todayValue(),
                    time: current.time || timeValue(),
                  }))
                }
              >
                <option value="until">Until I change it</option>
                <option value="custom">Custom</option>
              </select>
            </label>

            {draftSchedule.mode === "custom" ? (
              <div className="wa-about-when">
                <label>
                  Date
                  <input
                    type="date"
                    value={draftSchedule.date}
                    onChange={(event) =>
                      setDraftSchedule((current) => ({
                        ...current,
                        date: event.target.value,
                      }))
                    }
                  />
                </label>
                <label>
                  Time
                  <input
                    type="time"
                    value={draftSchedule.time}
                    onChange={(event) =>
                      setDraftSchedule((current) => ({
                        ...current,
                        time: event.target.value,
                      }))
                    }
                  />
                </label>
              </div>
            ) : null}

            <ul className="wa-about-presets">
              {ABOUT_PRESETS.map((preset) => (
                <li key={preset.text}>
                  <button
                    type="button"
                    onClick={() => setAboutDraft(`${preset.emoji} ${preset.text}`)}
                  >
                    <span>{preset.emoji}</span>
                    {preset.text}
                  </button>
                </li>
              ))}
            </ul>

            <footer>
              <button
                type="button"
                aria-label="Clear about"
                onClick={() => setAboutDraft("")}
              >
                <Trash2 size={18} strokeWidth={1.75} />
              </button>
              <button type="button" aria-label="Save about" onClick={saveAbout} disabled={saving}>
                <Check size={18} strokeWidth={2} />
              </button>
            </footer>
          </div>
        </div>
      ) : null}

      {toast ? <div className="wa-edit-toast">{toast}</div> : null}
    </div>
  );
}

function LockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.75" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

export default EditProfile;
