# Comments

The Express app registers GET and POST /api/posts/:id/comments, POST /api/comments/:id/replies, and PATCH and DELETE /api/comments/:id. GET returns a flat comments array ordered by creation time and ID. DELETE preserves replies and returns a sanitized placeholder.

## Tests

From backend, install the backend and module dependencies once.

```powershell
npm ci
npm ci --prefix src/modules/comments
npm ci --prefix src/modules/votes
npm test
```

The combined command runs comments and voting against disposable MongoDB replica sets. The first run may download a MongoDB binary. Tests create their own JWT secret and database. Run only comments with `npm test --prefix src/modules/comments`.
