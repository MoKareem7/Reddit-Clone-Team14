
import {
    ArrowBigUp,
    ArrowBigDown,
    MessageCircle,
    Hash
} from "lucide-react";

import "../posts.css";
import PostActionsMenu from "./PostActionsMenu";

import PostImage from "./PostImage.jsx";
export default function PostCard({
    post,
    onEdit,
    onDelete,
    onModerate
}){

    const formattedDate = new Date(
        post.createdAt
    ).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });

    return (
        <article className="post-card">

            {/* Post header */}
            <header className="post-card__header">

                {post.community.iconUrl ? (
                    <img
                        className="post-card__community-icon"
                        src={post.community.iconUrl}
                        alt=""
                    />
                ) : (
                    <div className="post-card__community-icon">
                        <Hash size={20} />
                    </div>
                )}

                <div className="post-card__metadata">

                    <a
                        href={`/communities/${post.communityId}`}
                        className="post-card__community post-card__link"
                    >
                        r/{post.community.name}
                    </a>

                    <div className="post-card__meta">

                    <a
                        href={`/users/${post.authorId}`}
                        className="post-card__link"
                    >
                        u/{post.author.username}
                    </a>
                        <span>·</span>

                        <time dateTime={post.createdAt}>
                            {formattedDate}
                        </time>

                    </div>

                </div>
                <PostActionsMenu
                    post={post}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onModerate={onModerate}
                />

            </header>

            {/* Post title */}
            <h2 className="post-card__title">
                <a
                    href={`/posts/${post.id}`}
                    className="post-card__link"
                >
                    {post.title}
                </a>
            </h2>

            {/* Post content */}
            {post.content && (
                <p className="post-card__content">
                    {post.content}
                </p>
            )}

            {/* Optional post image */}
            {post.imageUrl && (
                <PostImage
                    key={post.imageUrl}
                    imageUrl={post.imageUrl}
                    title={post.title}
                />
            )}

            {/* Post actions */}
            <footer className="post-card__actions">

                <div className="post-card__votes">

                    <button
                        type="button"
                        className="post-card__vote-button"
                        aria-label="Upvote"
                        aria-pressed={post.userVote === 1}
                        disabled
                    >
                        <ArrowBigUp size={20} />
                    </button>

                    <span className="post-card__score">
                        {post.score}
                    </span>

                    <button
                        type="button"
                        className="post-card__vote-button"
                        aria-label="Downvote"
                        aria-pressed={post.userVote === -1}
                        disabled
                    >
                        <ArrowBigDown size={20} />
                    </button>

                </div>

            <a
                href={`/posts/${post.id}`}
                className="btn btn--secondary btn--sm"
                aria-label={`${post.commentCount} comments`}
            >           
                <MessageCircle size={18} />
                {post.commentCount}
            </a>

            </footer>

        </article>
    );
}
