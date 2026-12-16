# Comments integration

Pass postId, viewerId (null for guests), optional token, onSignIn and onCommentCountChange to CommentsSection. The component builds the thread from comments using parentCommentId and reads permission flags from each row. Requests default to http://localhost:5000/api and support VITE_API_URL.

## Browser checks

Complete the [backend setup](../../../../backend/src/modules/comments/README.md#tests). From frontend, run `npm ci` and make playwright-core available locally or set PLAYWRIGHT_CORE to its installation directory. The default browser is Edge. For Chrome in PowerShell run:

```powershell
$env:BROWSER_CHANNEL = 'chrome'
npm test
```

This runs both isolated previews and the two-user integration check against the real Express routes and temporary MongoDB. To run only the comments preview use `node src/features/comments/check-preview.mjs`.
