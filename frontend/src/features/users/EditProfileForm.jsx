import { useEffect, useState } from "react";
import { updateMe } from "./usersApi";
import ImagePicker from "../../shared/ui/ImagePicker.jsx";
import { resolveImageUrl } from "../../shared/api/images.api.js";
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
    const onKey = (e) => e.key === "Escape" && !saving && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  // Only allow Save when something actually changed
  const changed = bio !== (user.bio || "") || avatarUrl !== (user.avatarUrl || "");

  async function handleSubmit(e) {
    e.preventDefault();

    if (saving || !changed) return;
    setSaving(true);
    setErrors({});
    try {
      const url = await resolveImageUrl(avatarUrl, "avatars");
      setAvatarUrl(url); // Reuse the URL if saving the profile fails.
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
    <div className="auth-backdrop" onMouseDown={(e) => !saving && e.target === e.currentTarget && onClose()}>
      <div className="auth-modal edit-profile" role="dialog" aria-modal="true" aria-labelledby="edit-title">
        <button type="button" className="auth-close" disabled={saving} onClick={onClose} aria-label="Close">
          ✕
        </button>

        <h2 id="edit-title" className="auth-title">Edit profile</h2>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <label className="auth-field">
            <span className="auth-label">About (bio)</span>
            <textarea
              className={`auth-input edit-profile__bio ${errors.bio ? "auth-input--error" : ""}`}
              rows={4}
              disabled={saving}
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

          <ImagePicker label="Profile photo" variant="avatar" value={avatarUrl}
            disabled={saving} onChange={value => {
              setAvatarUrl(value);
              setErrors({});
            }} />
          {errors.avatarUrl && <p className="auth-error" role="alert">{errors.avatarUrl}</p>}

          {errors.form && <p className="auth-error" role="alert">{errors.form}</p>}

          <div className="edit-profile__actions">
            <button type="button" className="edit-profile__cancel" disabled={saving} onClick={onClose}>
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