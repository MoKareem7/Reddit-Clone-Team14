
import { useCallback } from "react";

import Feed from "./Feed";

import { getUserFeed } from "../api/feed.api";

export default function UserFeed({
    userId,
    limit = 10
}) {

    const fetchPage = useCallback(
        (options) => {
            return getUserFeed(
                userId,
                options
            );
        },
        [userId]
    );

    if (!userId) {
        return null;
    }

    return (
        <Feed
            key={userId}
            fetchPage={fetchPage}
            limit={limit}
        />
    );
}
