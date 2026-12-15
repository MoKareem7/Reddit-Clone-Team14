# Comments integration

Run npm ci and npm test in this directory. The HTTP suite starts a temporary MongoDB server. Set MONGOMS_SYSTEM_BINARY to reuse an installed mongod.

At startup await createCommentStore(sharedDb) from comment-store.js with a connected MongoDB Db. Register registerCommentRoutes(app, { store, authenticate, verifiedUserId, canAccessPost }) from comment-route.js on the root Express app after JSON parsing and optional authentication. Optional authentication should populate the verified principal for signed-in readers and allow anonymous readers. verifiedUserId(req) must return that principal’s ObjectId or hex ID, or null for anonymous requests. Supply mandatory authentication middleware for writes. canAccessPost(postId, viewerId) must resolve true only for an existing post visible to the viewer, who can be null on reads.

Creation returns the stored comment. Reads return an array of roots, with replies arrays ordered at every level by createdAt and then _id ascending.

Author edits and both soft-removal endpoints return HTTP 200 with the updated comment. A tombstone keeps its links and has null content and status deleted or removed. Missing status denotes an active comment. An authorized repeat removal, a competing second removal, or an edit of a tombstone returns 409. The first successful removal determines the status.

Supply canModeratePost(postId, viewerId) to registerCommentRoutes. Resolve the stored post's community on the server and use the shared community creator check for the verified viewer in that community. Return false when authority cannot be established. Post visibility is checked before moderation authority.
