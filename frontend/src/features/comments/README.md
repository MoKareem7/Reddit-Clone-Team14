# Post detail integration

Render CommentsSection with postId (string), viewerId (verified user ID string or null), canModerate (boolean for this post’s community), and onSignIn (opens host authentication). The backend checks permissions on every mutation.

The default request uses same-origin fetch. To use an authenticated shared client, pass a stable request(path, method, body, signal) function. Return parsed JSON, forward the optional AbortSignal, and reject errors with a numeric status. A 401 triggers sign-in and a 409 refreshes the tree.

The host entry loads variables.css, global.css, and layout.css. Pass getAuthorName(authorId) to look up names from shared user state. Missing names fall back to the author ID. The isolated preview imports these styles. From frontend, run node src/features/comments/check-preview.mjs with playwright-core installed or PLAYWRIGHT_CORE pointing to it. The check launches Edge and serves the preview with intercepted API responses.
