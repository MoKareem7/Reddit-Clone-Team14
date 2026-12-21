import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import "./image-picker.css";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024;

export default function ImagePicker({ label, value = "", onChange, disabled, variant = "icon" }) {
    const input = useRef(null);
    const [previewUrl, setPreviewUrl] = useState("");
    const [error, setError] = useState("");
    const preview = typeof value === "string" ? value : previewUrl;

    useEffect(() => () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
    }, [previewUrl]);

    function selectImage(event) {
        const file = event.target.files[0];
        event.target.value = "";
        if (!file) return;

        if (file.type && !ACCEPTED_TYPES.includes(file.type)) {
            setError("Only JPG, PNG and WEBP images are allowed");
            return;
        }
        if (!file.size || file.size > MAX_SIZE) {
            setError("Select an image smaller than or equal to 5 MB");
            return;
        }

        setError("");
        setPreviewUrl(URL.createObjectURL(file));
        onChange(file);
    }

    function removeImage() {
        setError("");
        setPreviewUrl("");
        onChange("");
    }

    return (
        <div className="image-picker" role="group" aria-label={label}>
            <span className="image-picker__label">{label}</span>
            {preview && (
                <img className={`image-picker__preview image-picker__preview--${variant}`}
                    src={preview} alt={`${label} preview`} />
            )}
            <input ref={input} type="file" hidden
                accept="image/jpeg,image/png,image/webp"
                aria-label={label} disabled={disabled} onChange={selectImage} />
            <div className="image-picker__actions">
                <button type="button" disabled={disabled} onClick={() => input.current?.click()}>
                    <ImagePlus size={18} aria-hidden="true" />
                    {value ? "Change image" : "Choose image"}
                </button>
                {value && <button type="button" disabled={disabled} onClick={removeImage}>Remove</button>}
            </div>
            <small>JPG, PNG or WEBP · Max 5 MB</small>
            {error && <p className="image-picker__error" role="alert">{error}</p>}
        </div>
    );
}
