import { useState, useEffect, useRef } from "react";

import { uploadImage } from "../api/posts.api.js";

export default function PostForm({
    initialValues = {},
    communities = [],
    isEdit = false,
    onSubmit,
    submitting = false,
    error = ""
}) {

    // Form state
    const [formData, setFormData] = useState({
        communityId: initialValues.communityId || "",
        title: initialValues.title || "",
        content: initialValues.content || "",
        imageUrl: initialValues.imageUrl || ""
    });

    const [validationError, setValidationError] =
        useState("");
    
    const [selectedImage, setSelectedImage] = useState(null);

    const [previewUrl, setPreviewUrl] = useState("");

    const [uploading, setUploading] = useState(false);

    const fileInputRef = useRef(null);

    const busy = submitting || uploading;

    useEffect(() => {

        return () => {

            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };

    }, [previewUrl]);

    // Handle input changes
    function handleChange(event) {

        const { name, value } = event.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));

        setValidationError("");
    }

    function removeSelectedImage() {

        setSelectedImage(null);
        setPreviewUrl("");

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }


    function handleImageChange(event) {

        const file = event.target.files[0];

        if (!file) return;

        setValidationError("");

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (file.type && !allowedTypes.includes(file.type)) {

            removeSelectedImage();

            setValidationError(
                "Only JPG, PNG and WEBP images are allowed"
            );

            return;
        }

        if (file.size > 5 * 1024 * 1024) {

            removeSelectedImage();

            setValidationError(
                "Image size cannot exceed 5 MB"
            );

            return;
        }

        setSelectedImage(file);

        setPreviewUrl(URL.createObjectURL(file));
    }


    async function handleSubmit(event) {

        event.preventDefault();

        if (busy) return;


        const title = formData.title.trim();

        const content = formData.content.trim();

        let imageUrl = formData.imageUrl.trim();


        // Validate community
        if (!isEdit && !formData.communityId) {

            setValidationError("Please select a community");
            return;
        }


        // Validate title
        if (title.length < 3 || title.length > 300) {

            setValidationError(
                "Title must be between 3 and 300 characters"
            );

            return;
        }


        // Validate content
        if (content.length > 40000) {

            setValidationError(
                "Content cannot exceed 40000 characters"
            );

            return;
        }


        // Require content, an image URL or a selected file
        if (!content && !imageUrl && !selectedImage) {

            setValidationError(
                "A post must contain text or an image"
            );

            return;
        }


        // Validate manually entered image URL
        if (imageUrl && !selectedImage) {

            try {

                const url = new URL(imageUrl);

                if (
                    url.protocol !== "http:" &&
                    url.protocol !== "https:"
                ) {
                    throw new Error("Invalid protocol");
                }

            } catch {

                setValidationError("Invalid image URL");
                return;
            }
        }


        setValidationError("");
        setUploading(true);


        try {

            // Upload the selected file first
            if (selectedImage) {

                imageUrl = await uploadImage(selectedImage);

                // Remember uploaded URL in case post submission fails
                setFormData(previous => ({
                    ...previous,
                    imageUrl
                }));

                removeSelectedImage();
            }


            // Prepare the normal post request
            const data = {
                title,
                content,
                imageUrl
            };


            if (!isEdit) {
                data.communityId = formData.communityId;
            }


            // Call the existing Create or Edit page callback
            await onSubmit(data);

        } catch (error) {

            setValidationError(error.message);

        } finally {

            setUploading(false);
        }
    }


    return (
        <form
            className="post-form"
            onSubmit={handleSubmit}
            noValidate
        >

            {/* Community */}

            <div className="post-form__field">

                <label htmlFor="communityId">
                    Community
                </label>

                {isEdit ? (

                    <input
                        id="communityId"
                        value={
                            initialValues.communityName
                                ? `r/${initialValues.communityName}`
                                : formData.communityId
                        }
                        disabled
                    />

                ) : (

                    <select
                        id="communityId"
                        name="communityId"
                        value={formData.communityId}
                        onChange={handleChange}
                        disabled={busy}
                    >

                        <option value="">
                            Select a community
                        </option>

                        {communities.map(community => (

                            <option
                                key={community.id}
                                value={community.id}
                            >
                                r/{community.name}
                            </option>

                        ))}

                    </select>

                )}

            </div>


            {/* Title */}

            <div className="post-form__field">

                <label htmlFor="title">
                    Title
                </label>

                <input
                    id="title"
                    name="title"
                    type="text"
                    placeholder="Enter a title"
                    value={formData.title}
                    onChange={handleChange}
                    maxLength={300}
                    disabled={busy}
                    required
                />

                <span className="post-form__character-count">
                    {formData.title.length}/300
                </span>

            </div>


            {/* Content */}

            <div className="post-form__field">

                <label htmlFor="content">
                    Content
                </label>

                <textarea
                    id="content"
                    name="content"
                    placeholder="Write your post..."
                    value={formData.content}
                    onChange={handleChange}
                    maxLength={40000}
                    rows={8}
                    disabled={busy}
                />

                <span className="post-form__character-count">
                    {formData.content.length}/40000
                </span>

            </div>


            {/* Image selection */}

            <div className="post-form__field">

                <label>Image (optional)</label>


                <div className="post-form__upload">

                    <span className="post-form__upload-icon">
                        ＋
                    </span>

                    <p>Upload an image from your computer</p>

                    <small>JPG, PNG or WEBP — Max 5 MB</small>

                    <input
                        ref={fileInputRef}
                        id="postImage"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageChange}
                        disabled={busy}
                        className="post-form__file-input"
                    />

                    <button
                        type="button"
                        className="post-form__upload-button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={busy}
                    >
                        Choose image
                    </button>

                    {selectedImage && (
                        <span className="post-form__filename">
                            {selectedImage.name}
                        </span>
                    )}

                </div>


                {(previewUrl || formData.imageUrl) && (

                    <div className="post-form__preview">

                        <img
                            src={previewUrl || formData.imageUrl}
                            alt="Post image preview"
                        />

                        <button
                            type="button"
                            className="post-form__remove-image"
                            disabled={busy}
                            onClick={() => {

                                removeSelectedImage();

                                setFormData(previous => ({
                                    ...previous,
                                    imageUrl: ""
                                }));
                            }}
                        >
                            Remove image
                        </button>

                    </div>

                )}


                <div className="post-form__separator">
                    <span>OR</span>
                </div>


                <label htmlFor="imageUrl">
                    Paste an image URL
                </label>

                <input
                    id="imageUrl"
                    name="imageUrl"
                    type="url"
                    placeholder="https://example.com/image.jpg"
                    value={formData.imageUrl}
                    onChange={handleChange}
                    disabled={busy || Boolean(selectedImage)}
                />

            </div>


            {/* Error message */}

            {(validationError || error) && (

                <p
                    className="post-form__error"
                    role="alert"
                >
                    {validationError || error}
                </p>

            )}

            {/* Submit button */}

            <div className="post-form__actions">

                <button
                    type="submit"
                    className="post-form__submit"
                    disabled={busy}
                >
                    {uploading && selectedImage
                        ? "Uploading image..."
                        : busy
                            ? "Please wait..."
                            : isEdit
                                ? "Save changes"
                                : "Publish post"}
                </button>

            </div>

        </form>
    );
}