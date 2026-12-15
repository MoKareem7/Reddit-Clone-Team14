import { useEffect, useState } from "react";
import { updateMe } from "./usersApi";
import { ProfileAvatar } from "./ProfilePage";
import "../auth/auth.css"; // reuses the popup styles
import "./users.css";

const BIO_MAX = 300; // contract: bio max 300

// Popup opened from ProfilePage. onSaved(updatedUser) runs after a successful save.
export default function EditProfileForm({ user, onClose, onSaved }) {
  const [bio, setBio] = useState(user.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || "");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Close with the Esc key
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Only allow Save when something actually changed
  const changed = bio !== (user.bio || "") || avatarUrl !== (user.avatarUrl || "");

  async function handleSubmit(e) {
    e.preventDefault();

    // Same avatar rule as the backend: http(s) link or empty
    const url = avatarUrl.trim();
    if (url && !/^https?:\/\/\S+$/i.test(url)) {
      setErrors({ avatarUrl: "Avatar must be an http(s) link" });
      return;
    }

    setSaving(true);
    try {
      const data = await updateMe({ bio, avatarUrl: url });
      onSaved(data.user); // update the page + Navbar
      onClose();
    } catch (err) {
      const first = err.details?.[0];
      setErrors(first?.field ? { [first.field]: first.message || err.message } : { form: err.message });
      setSaving(false);
    }
  }

  return (
    <div className="auth-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="auth-modal edit-profile" role="dialog" aria-modal="true" aria-labelledby="edit-title">
        <button type="button" className="auth-close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        <h2 id="edit-title" className="auth-title">Edit profile</h2>

        {/* Live preview of the avatar while typing the link */}
        <div className="edit-profile__preview">
          <ProfileAvatar user={{ ...user, avatarUrl: avatarUrl.trim() }} size={64} />
          <span>u/{user.username}</span>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <label className="auth-field">
            <span className="auth-label">About (bio)</span>
            <textarea
              className={`auth-input edit-profile__bio ${errors.bio ? "auth-input--error" : ""}`}
              rows={4}
              maxLength={BIO_MAX}
              value={bio}
              onChange={(e) => {
                setBio(e.target.value);
                setErrors({});
              }}
            />
            <span className="edit-profile__counter">{bio.length}/{BIO_MAX}</span>
            {errors.bio && <span className="auth-error">{errors.bio}</span>}
          </label>

          <label className="auth-field">
            <span className="auth-label">Avatar image link</span>
            <input
              className={`auth-input ${errors.avatarUrl ? "auth-input--error" : ""}`}
              type="url"
              placeholder="https://…  (leave empty for the default)"
              value={avatarUrl}
              onChange={(e) => {
                setAvatarUrl(e.target.value);
                setErrors({});
              }}
            />
            {errors.avatarUrl && <span className="auth-error">{errors.avatarUrl}</span>}
          </label>

          {errors.form && <p className="auth-error" role="alert">{errors.form}</p>}

          <div className="edit-profile__actions">
            <button type="button" className="edit-profile__cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="auth-submit edit-profile__save" disabled={!changed || saving}>
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}