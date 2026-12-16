# Post voting

Pass postId, score, userVote, signedIn and onVoteChange to VoteButtons. Share the confirmed result across feed and detail views. Pass token for Bearer authentication or use the session cookie. The default API base is http://localhost:5000/api and can be overridden with VITE_API_URL.

Follow the [browser test setup](../comments/README.md#browser-checks). From frontend run `node src/features/votes/check-preview.mjs` for the isolated voting preview, or `npm test` for all three checks.
