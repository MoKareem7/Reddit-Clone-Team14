
import { useEffect, useRef, useState } from "react";

import FeedSkeleton from "./FeedSkeleton";

import useFeed from "../hooks/useFeed";

import SortBar from "./SortBar";

import PostList from "../../posts/components/PostList";

import "../feed.css";

export default function Feed({
    fetchPage,
    limit = 10
}) {

    const {
        posts,
        sort,
        loading,
        error,
        hasMore,
        changeSort,
        loadMore,
        retry
    } = useFeed(fetchPage, limit);


    const sentinelRef = useRef(null);
    const [compact, setCompact] = useState(() => window.matchMedia("(min-width: 960px)").matches);


    // Automatic infinite scrolling
    useEffect(() => {

        const sentinel = sentinelRef.current;

        if (
            !sentinel ||
            loading ||
            error ||
            !hasMore ||
            typeof IntersectionObserver === "undefined"
        ) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {

                if (entries[0]?.isIntersecting) {
                    loadMore();
                }

            },
            {
                root: null,
                rootMargin: "200px",
                threshold: 0
            }
        );

        observer.observe(sentinel);

        return () => observer.disconnect();

    }, [loading, error, hasMore, loadMore]);


    return (
        <section
            className={`feed${compact ? " feed--compact" : ""}`}
            aria-label="Post feed"
            aria-busy={loading}
        >

            {/* Sorting controls */}
            <SortBar
                sort={sort}
                onSortChange={changeSort}
                compact={compact}
                onToggleView={() => setCompact(value => !value)}
            />


            {/* Posts */}
            <PostList posts={posts} />


            {/* Loading state */}
            {loading && (
                <FeedSkeleton
                    count={posts.length === 0 ? 3 : 1}
                />
            )}

            {/* Error state */}
            {error && (
                <div
                    className="feed__error"
                    role="alert"
                >
                    <p>{error}</p>

                    <button
                        type="button"
                        className="btn btn--secondary"
                        onClick={retry}
                    >
                        Try again
                    </button>
                </div>
            )}


            {/* Empty feed */}
            {!loading &&
                !error &&
                posts.length === 0 && (
                    <div className="feed__status">
                        No posts found.
                    </div>
                )}


            {/* Infinite scrolling sentinel */}
            {hasMore && !error && (
                <div
                    ref={sentinelRef}
                    className="feed__sentinel"
                    aria-hidden="true"
                />
            )}


            {/* Fallback if observer is unavailable */}
            {!loading &&
                !error &&
                hasMore &&
                typeof IntersectionObserver === "undefined" && (
                    <button
                        type="button"
                        className="btn btn--secondary"
                        onClick={loadMore}
                    >
                        Load more
                    </button>
                )}


            {/* End of feed */}
            {!loading &&
                !error &&
                !hasMore &&
                posts.length > 0 && (
                    <div className="feed__status">
                        You've reached the end.
                    </div>
                )}

        </section>
    );
}
