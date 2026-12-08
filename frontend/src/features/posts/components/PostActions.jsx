import { useState } from "react";

import { Link } from "react-router-dom";

import { deletePost } from "../api/posts.api.js";


export default function PostActions({
    post,
    onDeleted
}) {

    const [deleting, setDeleting] = useState(false);

    const [error, setError] = useState("");


    const canRemove =
        post.canDelete || post.canModerate;

    const isModeratorRemoval =
        !post.canDelete && post.canModerate;


    async function handleDelete() {

        if (deleting) return;


        const message = isModeratorRemoval

            ? "Are you sure you want to remove this post?"

            : "Are you sure you want to delete this post?";


        const confirmed = window.confirm(message);


        if (!confirmed) {
            return;
        }


        setDeleting(true);
        setError("");


        try {

            await deletePost(post.id);

            onDeleted?.(post.id);

        } catch (error) {

            setError(error.message);

        } finally {

            setDeleting(false);
        }
    }


    if (!post.canEdit && !canRemove) {
        return null;
    }


    return (
        <div className="post-actions">

            {post.canEdit && (

                <Link
                    className="post-actions__edit"
                    to={`/posts/${post.id}/edit`}
                >
                    Edit
                </Link>

            )}


            {canRemove && (

                <button
                    type="button"
                    className="post-actions__delete"
                    onClick={handleDelete}
                    disabled={deleting}
                >

                    {deleting

                        ? "Please wait..."

                        : isModeratorRemoval
                            ? "Remove"
                            : "Delete"}

                </button>

            )}


            {error && (

                <p
                    className="post-actions__error"
                    role="alert"
                >
                    {error}
                </p>

            )}

        </div>
    );
}