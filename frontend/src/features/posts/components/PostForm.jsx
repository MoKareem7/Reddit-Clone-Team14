import { useState } from "react";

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


    // Handle input changes
    function handleChange(event) {

        const { name, value } = event.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));

        setValidationError("");
    }


    // Handle form submission
    function handleSubmit(event) {

        event.preventDefault();

        if (submitting) {
            return;
        }

        const title = formData.title.trim();
        const content = formData.content.trim();
        const imageUrl = formData.imageUrl.trim();

        // Validate community
        if (!isEdit && !formData.communityId) {
            setValidationError(
                "Please select a community"
            );
            return;
        }

        // Validate title
        if (title.length < 3 || title.length > 300) {
            setValidationError(
                "Title must be between 3 and 300 characters"
            );
            return;
        }

        // Validate content length
        if (content.length > 40000) {
            setValidationError(
                "Content cannot exceed 40000 characters"
            );
            return;
        }

        // Require text or an image
        if (!content && !imageUrl) {
            setValidationError(
                "A post must contain text or an image"
            );
            return;
        }

        // Validate image URL
        if (imageUrl) {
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

        // Prepare submitted data
        const data = {
            title,
            content,
            imageUrl
        };

        // Community can only be set during creation
        if (!isEdit) {
            data.communityId = formData.communityId;
        }

        // Pass data to the parent component
        onSubmit(data);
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
                        disabled={submitting}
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
                    disabled={submitting}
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
                    disabled={submitting}
                />

                <span className="post-form__character-count">
                    {formData.content.length}/40000
                </span>

            </div>


            {/* Image URL */}

            <div className="post-form__field">

                <label htmlFor="imageUrl">
                    Image URL (optional)
                </label>

                <input
                    id="imageUrl"
                    name="imageUrl"
                    type="url"
                    placeholder="https://example.com/image.jpg"
                    value={formData.imageUrl}
                    onChange={handleChange}
                    disabled={submitting}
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
                    disabled={submitting}
                >

                    {submitting
                        ? "Please wait..."
                        : isEdit
                            ? "Save changes"
                            : "Publish post"}

                </button>

            </div>

        </form>
    );
}