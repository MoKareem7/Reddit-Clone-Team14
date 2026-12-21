import { useEffect, useRef, useState } from "react";
import { createCommunity, updateCommunityImages } from "./communitiesApi";
import ImagePicker from "../../shared/ui/ImagePicker.jsx";
import { resolveImageUrl } from "../../shared/api/images.api.js";
import "./communities.css";

export default function CommunityFormModal({ community, onClose, onSaved }) {
  const dialog = useRef(null);
  const editing = Boolean(community);
  const [form, setForm] = useState({
    name: community?.name ?? "",
    description: community?.description ?? "",
    iconUrl: community?.iconUrl ?? "",
    bannerUrl: community?.bannerUrl ?? ""
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  const name = form.name.trim().toLowerCase();
  const validName = /^[a-z0-9_]{3,30}$/.test(name);
  const imagesChanged = form.iconUrl !== community?.iconUrl || form.bannerUrl !== community?.bannerUrl;
  const canSubmit = !submitting && (editing ? imagesChanged : validName);

  function change(field, value) {
    setForm(previous => ({ ...previous, [field]: value }));
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      const iconUrl = await resolveImageUrl(form.iconUrl, "community-icons");
      change("iconUrl", iconUrl);
      const bannerUrl = await resolveImageUrl(form.bannerUrl, "community-banners");
      change("bannerUrl", bannerUrl);

      let result;
      if (editing) {
        const updates = {};
        if (iconUrl !== community.iconUrl) updates.iconUrl = iconUrl;
        if (bannerUrl !== community.bannerUrl) updates.bannerUrl = bannerUrl;
        result = await updateCommunityImages(community.id, updates);
      } else {
        result = await createCommunity({ name, description: form.description, iconUrl, bannerUrl });
      }
      onSaved(result.community);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <dialog ref={dialog} className="community-modal" aria-labelledby="community-modal-title"
      onCancel={event => { event.preventDefault(); if (!submitting) onClose(); }}>
      <h2 id="community-modal-title">{editing ? "Edit community images" : "Create a community"}</h2>
      {!editing && <p>Give your new community a name and tell people what it is about.</p>}
      <form onSubmit={handleSubmit} className="community-form">
        {!editing && <>
          <label>Community name
            <input required maxLength={30} value={form.name} onChange={event => change("name", event.target.value)} disabled={submitting} autoFocus />
            <small>3–30 letters, numbers or underscores.</small>
          </label>
          <label>Description
            <textarea rows={4} maxLength={500} value={form.description} onChange={event => change("description", event.target.value)} disabled={submitting} />
            <small>{form.description.length}/500</small>
          </label>
        </>}
        <ImagePicker label="Community icon (optional)" variant="icon" value={form.iconUrl}
          disabled={submitting} onChange={value => change("iconUrl", value)} />
        <ImagePicker label="Community banner (optional)" variant="banner" value={form.bannerUrl}
          disabled={submitting} onChange={value => change("bannerUrl", value)} />
        {error && <p role="alert" className="community-error">{error}</p>}
        <div className="community-actions">
          <button type="button" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" disabled={!canSubmit}>
            {submitting ? "Saving…" : editing ? "Save images" : "Create community"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
