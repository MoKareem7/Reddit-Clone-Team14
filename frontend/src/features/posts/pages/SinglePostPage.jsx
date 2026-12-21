import {
    useParams,
    useNavigate,
    Link
} from "react-router-dom";

import { ArrowLeft, Hash } from "lucide-react";
import { usePost } from "../hooks/usePost.js";

import PostActions from "../components/PostActions.jsx";

import AISummary from "../../ai/components/AISummary.jsx";

import PostImage from "../components/PostImage.jsx";

import { useState } from "react";

import { useAuth } from "../../auth/AuthContext";

import PostVoteControls from "../../votes/PostVoteControls";

import CommentsSection from "../../comments/CommentsSection";

export default function SinglePostPage({
    currentUser = null,
}) {

    const { id } = useParams();

    const navigate = useNavigate();

    const { openLogin } = useAuth();

    const [commentUpdate, setCommentUpdate] = useState(null);

    const viewerId =
        currentUser?.id ?? currentUser?._id ?? null;


    const { post, loading, error } =
        usePost(id, viewerId);


    function handleDeleted() {

        navigate("/", {
            replace: true
        });
    }


    if (loading) {
        return <p>Loading post...</p>;
    }


    if (error) {

        return (
            <div className="post-page">

                <p role="alert">{error}</p>

                <Link to="/">Return to feed</Link>

            </div>
        );
    }


    const hasContent =
        Boolean(post.content?.trim());


    const componentKey =
        `${post.id}-${viewerId ?? "guest"}`;

    const commentCount =
        commentUpdate?.key === componentKey &&
        commentUpdate.baseCount === post.commentCount
            ? commentUpdate.count
            : post.commentCount;


    function handleCommentCountChange(count) {

        setCommentUpdate({
            key: componentKey,
            baseCount: post.commentCount,
            count
        });
    }
    return (
        <section className="single-post-page">

            <article className="single-post">

                {/* Post information */}

                <header className="single-post__header">
                    <Link to="/" className="single-post-page__back" aria-label="Back to feed" title="Back to feed">
                        <ArrowLeft size={20} />
                    </Link>
                    <span className="single-post__community-icon" aria-hidden="true">
                        {post.community.iconUrl ? (
                            <img src={post.community.iconUrl} alt="" />
                        ) : (
                            <Hash size={20} />
                        )}
                    </span>
                    <Link to={`/communities/${post.communityId}`} className="single-post__community">

                        r/{post.community.name}
                    </Link>


                    <div className="single-post__metadata">

                        <span>
                            u/{post.author.username}
                        </span>

                        <time dateTime={post.createdAt}>

                            {new Date(
                                post.createdAt
                            ).toLocaleString()}

                        </time>

                    </div>

                </header>


                {/* Title */}

                <h1 className="single-post__title">

                    {post.title}

                </h1>


                {/* Text content */}

                {hasContent && (

                    <p className="single-post__content">

                        {post.content}

                    </p>

                )}


                {/* Image */}

                {post.imageUrl && (
                    <PostImage
                        key={post.imageUrl}
                        imageUrl={post.imageUrl}
                        title={post.title}
                    />
                )}


               {/* ==================== TEAM 3 - VOTING & COMMENT COUNT ==================== */}

                <div className="single-post__stats">

                    <PostVoteControls post={post} />

                    <span>
                        {commentCount} {commentCount === 1 ? "comment" : "comments"}
                    </span>

                </div>


                {/* Post management actions */}

                <PostActions
                    key={componentKey}
                    post={post}
                    onDeleted={handleDeleted}
                />


                {/* AI summarization */}

                {hasContent && (

                    <AISummary
                        key={`${componentKey}-${post.updatedAt}`}
                        postId={post.id}
                        isAuthenticated={Boolean(currentUser)}
                    />

                )}

            </article>


            {/* ==================== TEAM 3 - COMMENTS ==================== */}

            <section className="single-post__comments">

                <CommentsSection
                    key={componentKey}
                    postId={post.id}
                    viewerId={viewerId}
                    onSignIn={openLogin}
                    onCommentCountChange={handleCommentCountChange}
                />

            </section>

        </section>
    );
}