
const API_URL =
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api";

// Shared request function
async function fetchFeed(
    endpoint,
    {
        sort = "new",
        page = 1,
        limit = 10,
        signal
    } = {}
) {
    const params = new URLSearchParams({
        sort,
        page: String(page),
        limit: String(limit)
    });

    const response = await fetch(
        `${API_URL}${endpoint}?${params}`,
        {
            method: "GET",
            credentials: "include",
            signal
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error?.message ||
            "Failed to fetch posts"
        );
    }

    return data;
}

// Home Feed
export function getHomeFeed(options = {}) {
    return fetchFeed("/feed", options);
}

// Community Feed
export function getCommunityFeed(
    communityId,
    options = {}
) {
    return fetchFeed(
        `/communities/${encodeURIComponent(communityId)}/posts`,
        options
    );
}

// User Profile Feed
export function getUserFeed(
    userId,
    options = {}
) {
    return fetchFeed(
        `/users/${encodeURIComponent(userId)}/posts`,
        options
    );
}
