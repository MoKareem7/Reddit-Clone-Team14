# Post voting

`PUT /api/posts/:id/vote` accepts a JSON object with a numeric `value` of `1`, `-1` or `0`. Zero removes the viewer's vote. A successful response contains `postId`, the sum of active votes in `score`, and the signed `viewerVote` (zero when absent). Both numbers come from the same aggregation after the write. Another request from the same viewer can change the vote before that read.

## Connecting the backend

The branch currently has empty shared, auth and posts modules. When those are available, wire the following into Express startup.

1. Pass the shared MongoDB driver's connected `Db` to `await createVoteStore(db)` from `vote-store.js`. Await initialization before accepting traffic so MongoDB enforces the unique compound index on `postVotes`.
2. Enable the shared JSON body parser before calling `registerVoteRoute(app, { store, authenticate, verifiedUserId, canAccessPost })` from `vote-route.js` on the root Express app. The module registers the full path.
3. Supply the real authentication middleware and a synchronous `verifiedUserId(req)` accessor for the principal it verified. The adapter accepts a MongoDB ObjectId or its 24-character hex representation. The module assumes MongoDB ObjectIds for posts and users.
4. Supply `canAccessPost(postId, userId)` from Posts. It must return or resolve to true only when the post exists and that user can access it under the current post rules. A false result yields HTTP 404. Errors go to the app's error middleware.

Posts & Feeds can call `await store.readScore(postId, userId)` with ObjectIds. Omitting the user returns the post score with `viewerVote: 0`. Callers apply their usual post access checks before exposing this result.

## Running the tests

Run `npm ci` and `npm test` in this directory. Tests use Node's test runner, a test-only Express app and a real temporary MongoDB server. The first run downloads the server binary. To use an existing server, set `VOTES_TEST_MONGODB_URI` to a test connection with permission to create and drop a randomly named test database. Only the database created by the suite is dropped.
