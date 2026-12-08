import mongoose from "mongoose";
import Community from "../communities/community.model.js";
import User from "../users/user.model.js";

import Post from "../posts/post.model.js";
import { buildPostResponses } from "../posts/post.query.js";

function validateFeedParams({
    sort = "new",
    page = "1",
    limit = "10"
}) {
    if (!["new", "top"].includes(sort)) {
        throw Object.assign(
            new Error("Sort must be new or top"),
            { statusCode: 400 }
        );
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
        typeof page !== "string" ||
        !/^\d+$/.test(page) ||
        !Number.isSafeInteger(pageNumber) ||
        pageNumber < 1
    ) {
        throw Object.assign(
            new Error("Page must be a positive integer"),
            { statusCode: 400 }
        );
    }

    if (
        typeof limit !== "string" ||
        !/^\d+$/.test(limit) ||
        !Number.isInteger(limitNumber) ||
        limitNumber < 1 ||
        limitNumber > 50
    ) {
        throw Object.assign(
            new Error("Limit must be between 1 and 50"),
            { statusCode: 400 }
        );
    }

    return {
        sort,
        page: pageNumber,
        limit: limitNumber
    };
}

function getSortOptions(sort) {
    if (sort === "top") {
        return {
            score: -1,
            createdAt: -1,
            _id: -1
        };
    }

    return {
        createdAt: -1,
        _id: -1
    };
}

async function getPaginatedPosts(
    filter,
    query,
    viewerId = null
) {
    const { sort, page, limit } =
        validateFeedParams(query);

    const sortOptions = getSortOptions(sort);

    const totalItems = await Post.countDocuments(filter);

    const totalPages = Math.ceil(totalItems / limit);

    const pagination = {
        page,
        limit,
        totalItems,
        totalPages
    };

    // Handle empty results and out-of-range pages
    if (page > totalPages) {
        return {
            posts: [],
            pagination
        };
    }

    const skip = (page - 1) * limit;

    const posts = await Post.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean();

    const formattedPosts = await buildPostResponses(
        posts,
        viewerId
    );

    return {
        posts: formattedPosts,
        pagination
    };
}

export async function getHomeFeed(
    query = {},
    viewerId = null
) {
    const filter = {
        status: "active"
    };

    
    return getPaginatedPosts(
        filter,
        query,
        viewerId
    );
}


export async function getCommunityFeed(
    communityId,
    query = {},
    viewerId = null
) {
    // Validate the community ID
    if (!mongoose.isObjectIdOrHexString(communityId)) {
        throw Object.assign(
            new Error("Invalid community ID"),
            { statusCode: 400 }
        );
    }

    // Check whether the community exists
    const communityExists = await Community.exists({
        _id: communityId
    });

    if (!communityExists) {
        throw Object.assign(
            new Error("Community not found"),
            { statusCode: 404 }
        );
    }

    // Retrieve active posts from this community only
    const filter = {
        status: "active",
        communityId: communityId
    };

    return getPaginatedPosts(
        filter,
        query,
        viewerId
    );
}


export async function getUserFeed(
    userId,
    query = {},
    viewerId = null
) {
    // Validate the user ID
    if (!mongoose.isObjectIdOrHexString(userId)) {
        throw Object.assign(
            new Error("Invalid user ID"),
            { statusCode: 400 }
        );
    }

    // Check whether the user exists
    const userExists = await User.exists({
        _id: userId
    });

    if (!userExists) {
        throw Object.assign(
            new Error("User not found"),
            { statusCode: 404 }
        );
    }

    // Retrieve active posts created by this user
    const filter = {
        status: "active",
        authorId: userId
    };

    return getPaginatedPosts(
        filter,
        query,
        viewerId
    );
}
