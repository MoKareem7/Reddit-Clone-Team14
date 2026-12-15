# Post voting

Render VoteButtons with postId (string), score (integer), viewerVote (-1, 0 or 1), signedIn (boolean), and onVoteChange(result). Keep confirmed vote data in parent state keyed by postId and pass the same record to every view. Key the control by postId when recycling cards. Pass onSignIn to open the app sign-in flow.

The default request uses same-origin fetch. To use a shared authenticated client, pass requestVote(postId, value) returning a promise for { postId, score, viewerVote }. Reject failed requests and expose status 401 for expired sessions.

The app entry loads styles/variables.css, styles/global.css and styles/layout.css once in that order. The isolated Vite preview at /src/features/votes/preview.html imports them directly.

From frontend, run node src/features/votes/check-preview.mjs with playwright-core available (or PLAYWRIGHT_CORE pointing to its installation). The check starts Vite, intercepts the vote endpoint and exercises two controls in Edge. BROWSER_CHANNEL can select another installed Chromium channel.
