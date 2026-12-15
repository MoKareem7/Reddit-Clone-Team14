import Post from "./post.model.js";
import User from "../users/user.model.js";
import Community from "../communities/community.model.js";
import Comment from "../comments/comment.model.js";
import Vote from "../votes/vote.model.js";

import { serializePost } from "./post.serializer.js";

export async function buildPostResponses(
    posts,
    viewerId = null
) {
    if (posts.length === 0) {
        return [];
    }

    // 1. Populate authors and communities
    await Post.populate(posts, [
        {
            path: "authorId",
            model: User,
            select: "username displayName avatarUrl"
        },
        {
            path: "communityId",
            model: Community,
            select: "name iconUrl creatorId"
        }
    ]);

    //bya3mel array gedid fi bas el post ids ely f kol el posts
    const postIds = posts.map(post => post._id);

    //bya3mel pipeline of operations 3ala comments
    const commentCounts = await Comment.aggregate([
        {
            $match: { //b select only from all postIds the active comments only
                postId: { $in: postIds },
                status: "active"
            }
        },
        {
            $group: {//b count how many comments for each postId by grouping them l postID
                _id: "$postId",
                count: { $sum: 1 }
            }
        }
    ]);

    // 4. Retrieve the current user's votes
    const votes = viewerId
        ? await Vote.find({
            userId: viewerId,
            postId: { $in: postIds }
        }).lean()
        : [];

    // 5. Organize results into lookup maps byeb2a key-value pairs for easier retriavals
    const commentCountMap = new Map();

    for (const item of commentCounts) {
        commentCountMap.set(
            String(item._id),
            item.count
        );
    }

    const voteMap = new Map();

    for (const vote of votes) {
        voteMap.set(
            String(vote.postId),
            vote.value
        );
    }

    // 6. Serialize every post
    return posts.map(post =>
        serializePost(post, {
            viewerId,
            commentCount:
                commentCountMap.get(String(post._id)) ?? 0, //bt check 3al key law mawgood w if not return 0
            userVote:
                voteMap.get(String(post._id)) ?? 0
        })
    );
}