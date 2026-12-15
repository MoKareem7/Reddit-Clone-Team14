export function serializePost(
    post,
    {
        viewerId = null,
        commentCount,
        userVote = 0
    }
) {
    const author = post.authorId;
    const community = post.communityId;

    // Ensure the required related documents were populated
    if (!author?.username || !community?.name ||
        !community?.creatorId) {
        throw new Error(
            "Post author and community must be populated"
        );
    }

    // Only active posts should be exposed
    if (post.status !== "active") {
        throw new Error("Cannot serialize an inactive post");
    }

    // Check if the logged-in user owns the post
    const isAuthor =
        viewerId !== null &&
        String(viewerId) === String(author._id);

    // Check if the logged-in user created the community
    const isModerator =
        viewerId !== null &&
        String(viewerId) === String(community.creatorId);

    return {
        id: String(post._id),

        authorId: String(author._id),

        communityId: String(community._id),

        author: {
            id: String(author._id),
            username: author.username,
            displayName: author.displayName,
            avatarUrl: author.avatarUrl
        },

        community: {
            id: String(community._id),
            name: community.name,
            iconUrl: community.iconUrl
        },

        title: post.title,
        content: post.content,
        imageUrl: post.imageUrl,

        score: post.score,
        commentCount: commentCount,
        userVote: viewerId === null ? 0 : userVote,

        status: post.status,

        canEdit: isAuthor,
        canDelete: isAuthor,
        canModerate: isModerator,

        createdAt: post.createdAt.toISOString(),
        updatedAt: post.updatedAt.toISOString()
    };
}