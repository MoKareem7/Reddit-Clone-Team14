
import {
    MessageCircle,
    Hash
} from "lucide-react";

import "../posts.css";
import PostActionsMenu from "./PostActionsMenu";
import { useNavigate } from "react-router-dom";
import PostImage from "./PostImage.jsx";
import PostVoteControls from "../../votes/PostVoteControls";
export default function PostCard({
    post,
    onEdit,
    onDelete,
    onModerate
}){
    const navigate = useNavigate();


    function handlePostClick(event) {

        // Ignore clicks handled by another component
        if (event.defaultPrevented) return;

        const target = event.target;

        if (!(target instanceof Element)) return;

        if (!event.currentTarget.contains(target)) return;


        // Don't navigate when clicking buttons, links or other controls
        if (
            target.closest(
                "button, a, input, textarea, select, [role='button'], [role='menuitem']"
            )
        ) {
            return;
        }


        // Allow users to select and copy post content
        if (window.getSelection()?.toString()) {
            return;
        }


        navigate(`/posts/${post.id}`);
    }

    const formattedDate = new Date(
        post.createdAt
    ).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });

    return (
        <article className="post-card"
        onClick={handlePostClick}
        >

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
                        href={`/user/${encodeURIComponent(post.author.username)}`}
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

                {/* ==================== TEAM 3 - VOTING ==================== */}

                <PostVoteControls post={post} />
                {/* ==================== TEAM 3 - COMMENTS LINK ==================== */}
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
