# Post voting

PUT /api/posts/:id/vote accepts a numeric value of 1, -1 or 0. Zero clears the authenticated user's vote. The response contains postId, score and userVote. The vote and post score update share a MongoDB transaction.

## Tests

Follow the [backend test setup](../comments/README.md#tests). Run `npm test --prefix src/modules/votes` from backend to run voting alone. The tests cover concurrent requests, unique vote pairs, score consistency and rollback before retry.
