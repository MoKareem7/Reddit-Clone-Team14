import { apiClient } from "../../../shared/api/apiClient";


// ==================== SHARED FEED REQUEST ====================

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

    return apiClient(
        `${endpoint}?${params}`,
        {
            method: "GET",
            signal
        }
    );
}


// ==================== HOME FEED ====================

export function getHomeFeed(options = {}) {
    return fetchFeed("/feed", options);
}


// ==================== COMMUNITY FEED ====================

export function getCommunityFeed(
    communityId,
    options = {}
) {
    return fetchFeed(
        `/communities/${encodeURIComponent(communityId)}/posts`,
        options
    );
}


// ==================== USER PROFILE FEED ====================

export function getUserFeed(
    userId,
    options = {}
) {
    return fetchFeed(
        `/users/${encodeURIComponent(userId)}/posts`,
        options
    );
}