
import Feed from "../components/Feed";

import { getHomeFeed } from "../api/feed.api";

export default function HomeFeedPage() {

    return (
        <Feed
            fetchPage={getHomeFeed}
            limit={10}
        />
    );
}
