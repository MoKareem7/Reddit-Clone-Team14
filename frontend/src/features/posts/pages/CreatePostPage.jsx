import { useState } from "react";
import {
    useNavigate,
    Link,
    useSearchParams
} from "react-router-dom";

import { useAuth } from "../../auth/AuthContext";

import PostForm from "../components/PostForm.jsx";
import { createPost } from "../api/posts.api.js";

export default function CreatePostPage({
    currentUser = null,
    communities = [],
    communitiesLoading = false,
    communitiesError = ""
}) {
    const navigate = useNavigate();
    const { openLogin } = useAuth();

    const [searchParams] = useSearchParams();

    const requestedCommunityId =
        searchParams.get("communityId");

    const selectedCommunityId = communities.some(
        community => community.id === requestedCommunityId
    )
        ? requestedCommunityId
        : "";

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    async function handleCreate(data) {
        if (submitting) return;

        setSubmitting(true);
        setError("");

        try {
            const post = await createPost(data);

            navigate(`/posts/${post.id}`, {
                replace: true
            });

        } catch (error) {
            setError(error.message);

        } finally {
            setSubmitting(false);
        }
    }

    if (!currentUser) {
        return (
            <section className="post-page">
                <div className="post-page__empty">
                    <h2>Log in to create a post</h2>

                    <p>
                        Join the conversation and share
                        something with your community.
                    </p>

                    <button
                        type="button"
                        onClick={openLogin}
                        className="post-page__primary-link"
                    >
                        Log in
                    </button>
                </div>
            </section>
        );
    }

    return (
        <section className="post-page">

            <header className="post-page__header">
                <div>
                    <h1 className="post-page__heading">
                        Create a post
                    </h1>

                    <p className="post-page__description">
                        Share something with your community.
                    </p>
                </div>

                <Link
                    to={
                        selectedCommunityId
                            ? `/communities/${selectedCommunityId}`
                            : "/"
                    }
                    className="post-page__cancel"
                >
                    Cancel
                </Link>
            </header>

            {communitiesLoading ? (

                <div className="post-page__loading">
                    Loading communities...
                </div>

            ) : communitiesError ? (

                <p className="post-page__error" role="alert">
                    {communitiesError}
                </p>

            ) : communities.length === 0 ? (

                <div className="post-page__empty">

                    <h2>No joined communities</h2>

                    <p>
                        You need to join a community
                        before creating a post.
                    </p>

                    <Link
                        to="/"
                        className="post-page__primary-link"
                    >
                        Return to feed
                    </Link>

                </div>

            ) : (

                <PostForm
                    key={requestedCommunityId ?? "default"}
                    initialValues={{
                        communityId: selectedCommunityId
                    }}
                    communities={communities}
                    onSubmit={handleCreate}
                    submitting={submitting}
                    error={error}
                />

            )}

            <div className="post-page__guidelines">
                <h3>Before posting</h3>

                <p>
                    Make sure your post follows the
                    rules of your selected community.
                </p>
            </div>

        </section>
    );
}