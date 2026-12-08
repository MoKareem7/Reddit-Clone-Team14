
import { useCallback } from "react";

import Feed from "./Feed";

import { getCommunityFeed } from "../api/feed.api";

export default function CommunityFeed({
    communityId,
    limit = 10
}) {

    const fetchPage = useCallback(
        (options) => {
            return getCommunityFeed(
                communityId,
                options
            );
        },
        [communityId]
    );

    if (!communityId) {
        return null;
    }

    return (
        <Feed
            key={communityId}
            fetchPage={fetchPage}
            limit={limit}
        />
    );
}
