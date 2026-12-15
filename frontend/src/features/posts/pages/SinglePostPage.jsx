import {
    useParams,
    useNavigate,
    Link
} from "react-router-dom";

import { usePost } from "../hooks/usePost.js";

import PostActions from "../components/PostActions.jsx";

import AISummary from "../../ai/components/AISummary.jsx";

import PostImage from "../components/PostImage.jsx";

export default function SinglePostPage({
    currentUser = null,
    VoteComponent = null,
    CommentsComponent = null
}) {

    const { id } = useParams();

    const navigate = useNavigate();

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


    return (
        <section className="single-post-page">

            <Link
                to="/"
                className="single-post-page__back"
            >
                Back to feed
            </Link>


            <article className="single-post">

                {/* Post information */}

                <header className="single-post__header">

                    <div className="single-post__community">

                        r/{post.community.name}

                    </div>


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


                {/* Voting and comments count */}

                <div className="single-post__stats">

                    {VoteComponent ? (

                        <VoteComponent
                            key={componentKey}
                            postId={post.id}
                            score={post.score}
                            userVote={post.userVote}
                        />

                    ) : (

                        <span>
                            Score: {post.score}
                        </span>

                    )}


                    <span>
                        {post.commentCount} comments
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


            {/* Comments section */}

            <section className="single-post__comments">

                <h2>Comments</h2>

                {CommentsComponent ? (

                    <CommentsComponent
                        key={componentKey}
                        postId={post.id}
                    />

                ) : (

                    <p>
                        Comments are not integrated yet.
                    </p>

                )}

            </section>

        </section>
    );
}