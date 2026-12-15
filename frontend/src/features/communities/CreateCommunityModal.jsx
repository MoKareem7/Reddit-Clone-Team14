import { useEffect, useRef, useState } from "react";
import { createCommunity } from "./communitiesApi";
import "./communities.css";

export default function CreateCommunityModal({ onClose, onCreated }) {
  const dialog = useRef(null);
  const [form, setForm] = useState({ name: "", description: "", iconUrl: "", bannerUrl: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  const name = form.name.trim().toLowerCase();
  const validName = /^[a-z0-9_]{3,30}$/.test(name);

  function change(field, value) {
    setForm(previous => ({ ...previous, [field]: value }));
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validName || submitting) return;
    setSubmitting(true);
    setError("");
    let result;
    try {
      result = await createCommunity({ ...form, name });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
      return;
    }
    onCreated(result.community);
  }

  return (
    <dialog ref={dialog} className="community-modal" aria-labelledby="community-modal-title"
      onCancel={event => { event.preventDefault(); if (!submitting) onClose(); }}>
      <h2 id="community-modal-title">Create a community</h2>
      <p>Give your new community a name and tell people what it is about.</p>
      <form onSubmit={handleSubmit} className="community-form">
        <label>Community name
          <input required maxLength={30} value={form.name} onChange={event => change("name", event.target.value)} disabled={submitting} autoFocus />
          <small>3–30 letters, numbers or underscores.</small>
        </label>
        <label>Description
          <textarea rows={4} maxLength={500} value={form.description} onChange={event => change("description", event.target.value)} disabled={submitting} />
          <small>{form.description.length}/500</small>
        </label>
        <label>Icon URL (optional)
          <input type="url" value={form.iconUrl} onChange={event => change("iconUrl", event.target.value)} disabled={submitting} />
        </label>
        <label>Banner URL (optional)
          <input type="url" value={form.bannerUrl} onChange={event => change("bannerUrl", event.target.value)} disabled={submitting} />
        </label>
        {error && <p role="alert" className="community-error">{error}</p>}
        <div className="community-actions">
          <button type="button" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" disabled={!validName || submitting}>{submitting ? "Creating…" : "Create community"}</button>
        </div>
      </form>
    </dialog>
  );
}

