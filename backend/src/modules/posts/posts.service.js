import mongoose from "mongoose";

import Post from "./post.model.js";
import Community from "../communities/community.model.js";
import Membership from "../communities/membership.model.js";

import { AppError } from "../../shared/utils/AppError.js";
import { buildPostResponses } from "./post.query.js";


export async function createPost(authorId, data) {

    // 1. Check authentication
    if (!authorId) {
        throw new AppError(401, "You need to log in first");
    }

    // 2. Validate request body
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new AppError(400, "Invalid request body");
    }

    const {
        communityId,
        title,
        content = "",
        imageUrl = ""
    } = data;

    // 3. Validate community ID
    if (
        typeof communityId !== "string" ||
        !mongoose.isObjectIdOrHexString(communityId)
    ) {
        throw new AppError(400, "Invalid community ID");
    }

    // 4. Validate title
    if (
        typeof title !== "string" ||
        title.trim().length < 3 ||
        title.trim().length > 300
    ) {
        throw new AppError(
            400,
            "Title must be between 3 and 300 characters"
        );
    }

    // 5. Validate content
    if (
        typeof content !== "string" ||
        content.trim().length > 40000
    ) {
        throw new AppError(
            400,
            "Content must be text with at most 40000 characters"
        );
    }

    // 6. Validate image URL
    if (typeof imageUrl !== "string") {
        throw new AppError(400, "Image URL must be text");
    }

    if (imageUrl.trim() !== "") {
        let url;

        try {
            url = new URL(imageUrl.trim());
        } catch {
            throw new AppError(400, "Invalid image URL");
        }

        if (url.protocol !== "http:" &&
            url.protocol !== "https:") {
            throw new AppError(400, "Invalid image URL");
        }
    }

    // 7. Require content or an image
    if (content.trim() === "" && imageUrl.trim() === "") {
        throw new AppError(
            400,
            "A post must contain text or an image"
        );
    }

    // 8. Check whether the community exists
    const community = await Community.findById(communityId);

    if (!community) {
        throw new AppError(404, "Community not found");
    }

    // 9. Check community membership
    const membership = await Membership.exists({
        userId: authorId,
        communityId: communityId
    });

    if (!membership) {
        throw new AppError(
            403,
            "You must join this community before posting"
        );
    }

    // 10. Create the post
    const post = await Post.create({
        authorId: authorId,
        communityId: communityId,
        title: title.trim(),
        content: content.trim(),
        imageUrl: imageUrl.trim(),
        score: 0,
        status: "active"
    });

    // 11. Prepare the API response
    const results = await buildPostResponses(
        [post],
        authorId
    );

    return results[0];
}
export async function getPostById(postId, viewerId = null) {

    // 1. Validate the post ID
    if (!mongoose.isObjectIdOrHexString(postId)) {
        throw new AppError(400, "Invalid post ID");
    }

    // 2. Retrieve the active post
    const post = await Post.findOne({
        _id: postId,
        status: "active"
    });

    // 3. Check if the post exists
    if (!post) {
        throw new AppError(404, "Post not found");
    }

    // 4. Prepare the API response
    const results = await buildPostResponses(
        [post],
        viewerId
    );

    return results[0];
}
export async function updatePost(postId, authorId, data) {

    // 1. Check authentication
    if (!authorId) {
        throw new AppError(401, "You need to log in first");
    }

    // 2. Validate the post ID
    if (!mongoose.isObjectIdOrHexString(postId)) {
        throw new AppError(400, "Invalid post ID");
    }

    // 3. Validate request body
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new AppError(400, "Invalid request body");
    }

    // 4. Retrieve the existing active post
    const post = await Post.findOne({
        _id: postId,
        status: "active"
    });

    if (!post) {
        throw new AppError(404, "Post not found");
    }

    // 5. Check ownership
    if (String(post.authorId) !== String(authorId)) {
        throw new AppError(
            403,
            "You can only edit your own posts"
        );
    }

    // 6. Collect and validate editable fields
    const updates = {};

    if (data.title !== undefined) {

        if (
            typeof data.title !== "string" ||
            data.title.trim().length < 3 ||
            data.title.trim().length > 300
        ) {
            throw new AppError(
                400,
                "Title must be between 3 and 300 characters"
            );
        }

        updates.title = data.title.trim();
    }

    if (data.content !== undefined) {

        if (
            typeof data.content !== "string" ||
            data.content.trim().length > 40000
        ) {
            throw new AppError(400, "Invalid post content");
        }

        updates.content = data.content.trim();
    }

    if (data.imageUrl !== undefined) {

        if (typeof data.imageUrl !== "string") {
            throw new AppError(400, "Image URL must be text");
        }

        const imageUrl = data.imageUrl.trim();

        if (imageUrl !== "") {

            let url;

            try {
                url = new URL(imageUrl);
            } catch {
                throw new AppError(400, "Invalid image URL");
            }

            if (
                url.protocol !== "http:" &&
                url.protocol !== "https:"
            ) {
                throw new AppError(400, "Invalid image URL");
            }
        }

        updates.imageUrl = imageUrl;
    }

    // 7. Make sure there is something to update
    if (Object.keys(updates).length === 0) {
        throw new AppError(
            400,
            "No editable fields provided"
        );
    }

    // 8. Validate the final post state
    const finalContent = updates.content ?? post.content;
    const finalImageUrl = updates.imageUrl ?? post.imageUrl;

    if (!finalContent && !finalImageUrl) {
        throw new AppError(
            400,
            "A post must contain text or an image"
        );
    }

    // 9. Prepare the update conditions
    const filter = {
        _id: postId,
        authorId: authorId,
        status: "active"
    };

    // Protect against simultaneous updates
    if (updates.content === "" && updates.imageUrl === undefined) {
        filter.imageUrl = {
            $type: "string",
            $ne: ""
        };
    }

    if (updates.imageUrl === "" && updates.content === undefined) {
        filter.content = {
            $type: "string",
            $ne: ""
        };
    }

    // 10. Update the database document
    const updatedPost = await Post.findOneAndUpdate(
        filter,
        { $set: updates },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedPost) {
        const exists = await Post.exists({
            _id: postId,
            status: "active"
        });

        if (!exists) {
            throw new AppError(404, "Post not found");
        }

        throw new AppError(
            400,
            "Update would leave the post without content or an image"
        );
    }

    // 11. Prepare the API response
    const results = await buildPostResponses(
        [updatedPost],
        authorId
    );

    return results[0];
}
export async function deletePost(postId, userId) {

    // 1. Check authentication
    if (!userId) {
        throw new AppError(401, "You need to log in first");
    }

    // 2. Validate the post ID
    if (!mongoose.isObjectIdOrHexString(postId)) {
        throw new AppError(400, "Invalid post ID");
    }

    // 3. Retrieve the existing active post
    const post = await Post.findOne({
        _id: postId,
        status: "active"
    });

    if (!post) {
        throw new AppError(404, "Post not found");
    }

    // 4. Check whether the user is the author
    const isAuthor =
        String(post.authorId) === String(userId);

    let updates;

    if (isAuthor) {

        // 5. Author deleting their own post
        updates = {
            status: "deleted",
            removedBy: null
        };

    } else {

        // 6. Check whether the user is the moderator
        const community = await Community.findById(
            post.communityId
        );

        if (!community) {
            throw new AppError(404, "Community not found");
        }

        const isModerator =
            String(community.creatorId) === String(userId);

        if (!isModerator) {
            throw new AppError(
                403,
                "You are not allowed to delete this post"
            );
        }

        // 7. Moderator removing someone else's post
        updates = {
            status: "removed",
            removedBy: userId
        };
    }

    // 8. Perform the soft deletion
    const deletedPost = await Post.findOneAndUpdate(
        {
            _id: postId,
            status: "active"
        },
        { $set: updates },
        {
            new: true,
            runValidators: true
        }
    );

    if (!deletedPost) {
        throw new AppError(404, "Post not found");
    }
}