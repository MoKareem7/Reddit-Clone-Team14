import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getPostById } from "../api/posts.api.js";
import { getCommunityFeed } from "../../feed/api/feed.api.js";


export default function RelatedPosts({ postId }) {

    const [result, setResult] = useState(null);
    const [revision, setRevision] = useState(0);


    // ==================== FETCH RELATED POSTS ====================

    useEffect(() => {

        const controller = new AbortController();

        async function loadRelatedPosts() {

            try {

                // Retrieve the current post to identify its community
                const post = await getPostById(postId, {
                    signal: controller.signal
                });

                if (controller.signal.aborted) return;


                // Retrieve highly ranked posts from that community
                const data = await getCommunityFeed(
                    post.communityId,
                    {
                        sort: "top",
                        page: 1,
                        limit: 6,
                        signal: controller.signal
                    }
                );

                if (controller.signal.aborted) return;


                // Exclude the current post
                const relatedPosts = data.posts
                    .filter(item => item.id !== post.id)
                    .slice(0, 5);


                setResult({
                    postId,
                    revision,
                    communityId: post.communityId,
                    communityName: post.community.name,
                    posts: relatedPosts
                });

            } catch (error) {

                if (controller.signal.aborted) return;

                setResult({
                    postId,
                    revision,
                    error: error.message
                });
            }
        }

        loadRelatedPosts();

        return () => controller.abort();

    }, [postId, revision]);


    const current =
        result?.postId === postId &&
        result?.revision === revision
            ? result
            : null;


    // ==================== RELATED POSTS SIDEBAR ====================

    return (
        <section className="related-posts">

            <h3>Related posts</h3>

            {!current ? (

                <p role="status">
                    Loading related posts...
                </p>

            ) : current.error ? (

                <div role="alert">

                    <p className="community-error">
                        {current.error}
                    </p>

                    <button
                        type="button"
                        className="community-retry-button"
                        onClick={() => setRevision(n => n + 1)}
                    >
                        Try again
                    </button>

                </div>

            ) : (

                <>

                    <p className="related-posts__description">
                        More from r/{current.communityName}
                    </p>

                    {current.posts.length === 0 ? (

                        <p className="related-posts__empty">
                            No other posts in this community yet.
                        </p>

                    ) : (

                        <ul className="related-posts__list">

                            {current.posts.map(post => (

                                <li key={post.id}>

                                    <Link
                                        to={`/posts/${post.id}`}
                                        className="related-post-card"
                                    >

                                        <div className="related-post-card__content">

                                            <h4>
                                                {post.title}
                                            </h4>

                                            <div className="related-post-card__stats">

                                                <span>
                                                    {post.score.toLocaleString()} points
                                                </span>

                                                <span>
                                                    ·
                                                </span>

                                                <span>
                                                    {post.commentCount}{" "}
                                                    {post.commentCount === 1
                                                        ? "comment"
                                                        : "comments"}
                                                </span>

                                            </div>

                                        </div>

                                        {post.imageUrl && (

                                            <img
                                                className="related-post-card__image"
                                                src={post.imageUrl}
                                                alt=""
                                                loading="lazy"
                                            />

                                        )}

                                    </Link>

                                </li>

                            ))}

                        </ul>

                    )}

                    <Link
                        to={`/communities/${current.communityId}`}
                        className="related-posts__explore"
                    >
                        View community →
                    </Link>

                </>

            )}

        </section>
    );
}