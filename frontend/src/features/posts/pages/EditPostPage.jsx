import { useState } from "react";

import {
    useParams,
    useNavigate,
    Link
} from "react-router-dom";

import PostForm from "../components/PostForm.jsx";
import { updatePost } from "../api/posts.api.js";
import { usePost } from "../hooks/usePost.js";

export default function EditPostPage({
    currentUser = null
}) {
    const { id } = useParams();

    const navigate = useNavigate();

    const viewerId =
        currentUser?.id ?? currentUser?._id ?? null;

    const {
        post,
        loading,
        error: loadError
    } = usePost(id, viewerId);

    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");

    async function handleUpdate(data) {
        if (submitting) return;

        setSubmitting(true);
        setSubmitError("");

        try {
            const updatedPost = await updatePost(id, data);

            navigate(`/posts/${updatedPost.id}`, {
                replace: true
            });

        } catch (error) {
            setSubmitError(error.message);

        } finally {
            setSubmitting(false);
        }
    }

    if (!currentUser) {
        return (
            <section className="post-page">

                <div className="post-page__empty">

                    <h2>Log in to edit your post</h2>

                    <p>
                        You need to be logged in
                        to manage your posts.
                    </p>

                    <Link
                        to="/login"
                        className="post-page__primary-link"
                    >
                        Log in
                    </Link>

                </div>

            </section>
        );
    }

    if (loading) {
        return (
            <section className="post-page">
                <div className="post-page__loading">
                    Loading post...
                </div>
            </section>
        );
    }

    if (loadError || !post) {
        return (
            <section className="post-page">

                <div className="post-page__empty">

                    <h2>Unable to load post</h2>

                    <p role="alert">
                        {loadError || "Post not found"}
                    </p>

                    <Link
                        to="/"
                        className="post-page__primary-link"
                    >
                        Return to feed
                    </Link>

                </div>

            </section>
        );
    }

    if (!post.canEdit) {
        return (
            <section className="post-page">

                <div className="post-page__empty">

                    <h2>Permission denied</h2>

                    <p>
                        You can only edit your own posts.
                    </p>

                    <Link
                        to={`/posts/${id}`}
                        className="post-page__primary-link"
                    >
                        Return to post
                    </Link>

                </div>

            </section>
        );
    }

    return (
        <section className="post-page">

            <header className="post-page__header">

                <div>
                    <h1 className="post-page__heading">
                        Edit post
                    </h1>

                    <p className="post-page__description">
                        Update your post in
                        {" "}r/{post.community.name}.
                    </p>
                </div>

                <Link
                    to={`/posts/${post.id}`}
                    className="post-page__cancel"
                >
                    Cancel
                </Link>

            </header>

            <PostForm
                key={post.id}

                initialValues={{
                    communityId: post.communityId,
                    communityName: post.community.name,
                    title: post.title,
                    content: post.content,
                    imageUrl: post.imageUrl
                }}

                isEdit={true}
                onSubmit={handleUpdate}
                submitting={submitting}
                error={submitError}
            />

            <div className="post-page__guidelines">

                <h3>Editing your post</h3>

                <p>
                    You can update your title, content
                    and image, but you cannot change
                    the original community.
                </p>

            </div>

        </section>
    );
}