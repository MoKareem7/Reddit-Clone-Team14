
import "../feed.css";

export default function FeedSkeleton({ count = 3 }) {

    return (
        <div
            className="feed-skeleton"
            role="status"
        >

            <span className="visually-hidden">
                Loading posts...
            </span>

            {Array.from({ length: count }, (_, index) => (
                <div
                    key={index}
                    className="feed-skeleton__card"
                    aria-hidden="true"
                >

                    {/* Post header */}
                    <div className="feed-skeleton__header">

                        <div className="skeleton skeleton--avatar" />

                        <div className="feed-skeleton__metadata">

                            <div className="skeleton skeleton--community" />

                            <div className="skeleton skeleton--meta" />

                        </div>

                    </div>

                    {/* Post title */}
                    <div className="skeleton skeleton--title" />

                    {/* Post content */}
                    <div className="skeleton skeleton--line" />

                    <div className="skeleton skeleton--line-short" />

                    {/* Post actions */}
                    <div className="feed-skeleton__actions">

                        <div className="skeleton skeleton--votes" />

                        <div className="skeleton skeleton--comments" />

                    </div>

                </div>
            ))}

        </div>
    );
}
