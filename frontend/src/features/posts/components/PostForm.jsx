import { useState } from "react";
import ImagePicker from "../../../shared/ui/ImagePicker.jsx";
import { resolveImageUrl } from "../../../shared/api/images.api.js";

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
    
    const [uploading, setUploading] = useState(false);
    const busy = submitting || uploading;

    // Handle input changes
    function handleChange(event) {

        const { name, value } = event.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));

        setValidationError("");
    }

    async function handleSubmit(event) {

        event.preventDefault();

        if (busy) return;


        const title = formData.title.trim();

        const content = formData.content.trim();

        let imageUrl = formData.imageUrl;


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


        // Require content or an image
        if (!content && !imageUrl) {

            setValidationError(
                "A post must contain text or an image"
            );

            return;
        }


        setValidationError("");
        setUploading(true);


        try {

            imageUrl = await resolveImageUrl(imageUrl, "posts");

            // Keep the uploaded URL if the post request needs to be retried.
            setFormData(previous => ({ ...previous, imageUrl }));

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


            <ImagePicker
                label="Image (optional)"
                variant="post"
                value={formData.imageUrl}
                disabled={busy}
                onChange={imageUrl => {
                    setFormData(previous => ({ ...previous, imageUrl }));
                    setValidationError("");
                }}
            />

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
                    {uploading && typeof formData.imageUrl !== "string"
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