
import {
    getHomeFeed,
    getCommunityFeed,
    getUserFeed
} from "./feed.service.js";

// GET /api/feed
export async function getHomeFeedController(req, res, next) {
    try {
        const viewerId = req.user?._id ?? null;

        const result = await getHomeFeed(
            req.query,
            viewerId
        );

        return res.status(200).json(result);

    } catch (error) {
        next(error);
    }
}



export async function getCommunityFeedController(req,res,next) {
    try {
        const communityId = req.params.id;

        const viewerId = req.user?._id ?? null;

        const result = await getCommunityFeed(
            communityId,
            req.query,
            viewerId
        );

        return res.status(200).json(result);

    } catch (error) {
        next(error);
    }
}


export async function getUserFeedController(req,res,next) {
    try {
        const userId = req.params.id;

        const viewerId = req.user?._id ?? null;

        const result = await getUserFeed(
            userId,
            req.query,
            viewerId
        );

        return res.status(200).json(result);

    } catch (error) {
        next(error);
    }
}
