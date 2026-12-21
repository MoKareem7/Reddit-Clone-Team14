import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Users } from "lucide-react";

import { getPostById } from "../api/posts.api.js";
import { getCommunityFeed } from "../../feed/api/feed.api.js";
import { getCommunityById } from "../../communities/communitiesApi.js";
import JoinLeaveButton from "../../communities/JoinLeaveButton";
import "../posts.css";

function PostCommunityCard({ community, onChanged }) {
    return (
        <section className="post-community-card" aria-label="About this community">
            <header className="post-community-card__header">
                <Link to={`/communities/${community.id}`} className="post-community-card__identity">
                    {community.iconUrl ? (
                        <img className="post-community-card__icon" src={community.iconUrl} alt="" />
                    ) : (
                        <span className="post-community-card__icon" aria-hidden="true">
                            {community.name[0].toUpperCase()}
                        </span>
                    )}
                    <span>r/{community.name}</span>
                </Link>
                <JoinLeaveButton community={community} onChanged={onChanged} />
            </header>

            <p className="community-info-description">
                {community.description || "No description provided."}
            </p>

            {community.createdAt && (
                <div className="community-info-row">
                    <CalendarDays size={17} />
                    Created {new Date(community.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric"
                    })}
                </div>
            )}

            <div className="community-info-members">
                <Users size={20} />
                <div>
                    <strong>{community.memberCount.toLocaleString()}</strong>
                    <span>{community.memberCount === 1 ? "Member" : "Members"}</span>
                </div>
            </div>
        </section>
    );
}

export default function RelatedPosts({ postId, onMembershipChanged }) {
    const [result, setResult] = useState(null);
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;

        async function loadSidebar() {
            try {
                const post = await getPostById(postId, { signal });
                if (signal.aborted) return;

                const [communityResult, feedResult] = await Promise.allSettled([
                    getCommunityById(post.communityId, { signal }),
                    getCommunityFeed(post.communityId, {
                        sort: "top",
                        page: 1,
                        limit: 6,
                        signal
                    })
                ]);

                if (signal.aborted) return;
                setResult({
                    postId,
                    revision,
                    communityId: post.communityId,
                    communityName: post.community.name,
                    community: communityResult.status === "fulfilled"
                        ? communityResult.value.community
                        : null,
                    communityError: communityResult.status === "rejected"
                        ? communityResult.reason.message
                        : "",
                    posts: feedResult.status === "fulfilled"
                        ? feedResult.value.posts.filter(item => item.id !== post.id).slice(0, 5)
                        : [],
                    feedError: feedResult.status === "rejected" ? feedResult.reason.message : ""
                });
            } catch (error) {
                if (!signal.aborted) {
                    setResult({ postId, revision, error: error.message });
                }
            }
        }

        loadSidebar();
        return () => controller.abort();
    }, [postId, revision]);

    const current = result?.postId === postId && result?.revision === revision
        ? result
        : null;

    function membershipChanged(updated) {
        setResult(previous => previous?.community?.id === updated.id
            ? { ...previous, community: updated }
            : previous);
        onMembershipChanged?.();
    }

    function retry() {
        setRevision(value => value + 1);
    }

    if (!current) return <p role="status">Loading community and related posts...</p>;

    if (current.error) {
        return <div role="alert">
            <p className="community-error">{current.error}</p>
            <button type="button" className="community-retry-button" onClick={retry}>Try again</button>
        </div>;
    }

    return (
        <>
            {current.community ? (
                <PostCommunityCard community={current.community} onChanged={membershipChanged} />
            ) : (
                <section className="post-community-card">
                    <Link to={`/communities/${current.communityId}`} className="post-community-card__identity">
                        r/{current.communityName}
                    </Link>
                    <p role="alert" className="community-error">{current.communityError || "Community details unavailable."}</p>
                    <button type="button" className="community-retry-button" onClick={retry}>Try again</button>
                </section>
            )}

            <section className="related-posts" aria-label="Related posts">
                <h3>Related posts</h3>
                {current.feedError ? (
                    <div role="alert">
                        <p className="community-error">{current.feedError}</p>
                        <button type="button" className="community-retry-button" onClick={retry}>Try again</button>
                    </div>
                ) : current.posts.length === 0 ? (
                    <p className="related-posts__empty">No other posts in this community yet.</p>
                ) : (
                    <ul className="related-posts__list">
                        {current.posts.map(post => (
                            <li key={post.id}>
                                <Link to={`/posts/${post.id}`} className="related-post-card">
                                    <div className="related-post-card__content">
                                        <h4>{post.title}</h4>
                                        <div className="related-post-card__stats">
                                            <span>{post.score.toLocaleString()} points</span>
                                            <span>·</span>
                                            <span>{post.commentCount} {post.commentCount === 1 ? "comment" : "comments"}</span>
                                        </div>
                                    </div>
                                    {post.imageUrl && (
                                        <img className="related-post-card__image" src={post.imageUrl} alt="" loading="lazy" />
                                    )}
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </>
    );
}
