# Reddit Clone — API Contracts

**Team 14 · CSE343 Web Development · v1.2**

Database: `reddit_clone`

Contract status: user routes and JWT helpers reviewed against source code; other endpoints are proposed, not verified. JSON below defines the required response format, not necessarily the current implementation.

## 1. Shared API conventions

- Base URL: `http://localhost:5000/api`. Endpoint paths below already include `/api`.
- Use `application/json`. Responses use named objects/arrays; `204` has no body.
- Expose `id` and reference IDs as strings (24-character MongoDB ObjectIds); dates are ISO 8601 UTC. Never expose `passwordHash` or `__v`; email is private to the account owner. Use explicit response serializers.
- JWT: payload `userId`; backend secret `JWT_SECRET`; `TOKEN_DAYS` defaults to 7. `requireAuth` sets `req.user` to the User document. Backend uses `req.user._id`; never trust client-supplied author/user IDs.
- Authentication accepts cookie `token` first, then `Authorization: Bearer <token>`. Cookie issuance and login/register response are pending confirmation. Browser cookie mode requires cookie parsing, credentialed CORS, `credentials: "include"`, secure cookie settings and CSRF protection.
- **Public:** no auth processing required. **Optional:** anonymous or authenticated; valid token personalizes results. **Required:** valid token required. Invalid/expired token on optional/required routes returns 401.
- Reject invalid IDs/inputs with 400, missing resources with 404, forbidden actions with 403 and duplicates with 409. Return 500 for unexpected errors without exposing stack traces.

### Standard error response

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Title is required",
    "details": [
      {
        "field": "title",
        "message": "Title is required"
      }
    ]
  }
}
```

`details` is optional. Global error middleware must map `AppError` to this shape (not yet verified).

| HTTP status | Error code |
|---|---|
| 400 | `VALIDATION_ERROR` |
| 401 | `UNAUTHENTICATED` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND` |
| 409 | `CONFLICT` |
| 429 | `RATE_LIMITED` |
| 500 | `INTERNAL_ERROR` |
| 502 / 503 | `AI_UNAVAILABLE` |

### Pagination and sorting

- `page`: positive integer, default 1. `limit`: 1–50, default 10. Invalid values → 400.
- Post lists: `sort=new|top`, default `new`. New: `createdAt DESC, id DESC`; Top: `score DESC, createdAt DESC, id DESC`.
- Empty lists return 200; `totalPages` is 0 when no results. Out-of-range pages return an empty array.

**Pagination object:**

```json
{
  "page": 1,
  "limit": 10,
  "totalItems": 1,
  "totalPages": 1
}
```

## 2. Team 1 — Authentication, users, communities and search

### POST `/api/auth/register` — Register

**Authentication:** Public

**Request body:**

```json
{
  "username": "seed_alice",
  "email": "seed_alice@example.com",
  "password": "<password>",
  "displayName": "Alice"
}
```

**Success — 201 Created**

```json
{
  "user": {
    "id": "6745abc12345678901234567",
    "username": "seed_alice",
    "displayName": "Alice",
    "bio": "Learning web development",
    "avatarUrl": "",
    "createdAt": "2026-11-26T12:00:00Z",
    "email": "seed_alice@example.com"
  },
  "token": "<JWT>"
}
```

**Rules:**

- Required: username, email, password. displayName is optional.
- Username: 3–25 lowercase letters/numbers/underscore; normalize username and email; validate email. Password: proposed minimum 8 characters, maximum 72 UTF-8 bytes with bcrypt; hash before storage.
- Response token/cookie issuance is proposed; confirm with auth controller.

**Errors:** 400 invalid input; 409 duplicate email/username.

---

### POST `/api/auth/login` — Log in

**Authentication:** Public

**Request body:**

```json
{
  "email": "seed_alice@example.com",
  "password": "<password>"
}
```

**Success — 200 OK**

```json
{
  "user": {
    "id": "6745abc12345678901234567",
    "username": "seed_alice",
    "displayName": "Alice",
    "bio": "Learning web development",
    "avatarUrl": "",
    "createdAt": "2026-11-26T12:00:00Z",
    "email": "seed_alice@example.com"
  },
  "token": "<JWT>"
}
```

**Rules:**

- Email is the proposed login identifier. Invalid credentials return a generic message.
- Confirm JSON token vs Set-Cookie with Team 1. Bearer logout clears client state; HttpOnly cookie logout requires a server endpoint clearing the cookie (proposed POST `/api/auth/logout`). Logout does not revoke an issued JWT.

**Errors:** 400 invalid input; 401 invalid credentials.

---

### GET `/api/users/me` — Current user

**Authentication:** Required

**Request body:** None.

**Success — 200 OK**

```json
{
  "user": {
    "id": "6745abc12345678901234567",
    "username": "seed_alice",
    "displayName": "Alice",
    "bio": "Learning web development",
    "avatarUrl": "",
    "createdAt": "2026-11-26T12:00:00Z",
    "email": "seed_alice@example.com"
  }
}
```

**Rules:**

- Return only the private user fields shown; do not return a raw Mongoose document.

**Errors:** 401 unauthenticated.

---

### GET `/api/users/:id` — Public profile

**Authentication:** Public

**Parameters:**

- `id`: ObjectId or stored lowercase username.

**Request body:** None.

**Success — 200 OK**

```json
{
  "user": {
    "id": "6745abc12345678901234567",
    "username": "seed_alice",
    "displayName": "Alice",
    "bio": "Learning web development",
    "avatarUrl": "",
    "createdAt": "2026-11-26T12:00:00Z"
  }
}
```

**Rules:**

- Trim parameter; if valid ObjectId, search by ID, otherwise search by username. No fallback after an ID lookup misses.
- Never expose email or password hash.

**Errors:** 404 user not found.

---

### PATCH `/api/users/me` — Update own profile

**Authentication:** Required

**Request body:**

```json
{
  "bio": "Learning React",
  "avatarUrl": ""
}
```

**Success — 200 OK**

```json
{
  "user": {
    "id": "6745abc12345678901234567",
    "username": "seed_alice",
    "displayName": "Alice",
    "bio": "Learning React",
    "avatarUrl": "",
    "createdAt": "2026-11-26T12:00:00Z",
    "email": "seed_alice@example.com"
  }
}
```

**Rules:**

- At least one editable field: bio or avatarUrl. Strings only; trim whitespace. Empty string clears a field. Bio max 300 characters. Avatar URL must be HTTP(S) or empty (validation still to be implemented).
- Ignore all other fields, including displayName, username, email and passwordHash. Empty or unknown-only update → 400.

**Errors:** 400 invalid input; 401 unauthenticated; 404 user not found.

---

### GET `/api/communities` — List communities

**Authentication:** Optional

**Parameters:**

- `page`, `limit`: shared pagination.

**Request body:** None.

**Success — 200 OK**

```json
{
  "communities": [
    {
      "id": "6745abc12345678901234569",
      "name": "programming",
      "description": "Discuss programming",
      "creatorId": "6745abc12345678901234567",
      "iconUrl": "",
      "bannerUrl": "",
      "memberCount": 2,
      "isMember": true,
      "isModerator": true,
      "createdAt": "2026-11-26T12:00:00Z",
      "updatedAt": "2026-11-26T12:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

**Rules:**

- Sort by name ascending, then ID.

**Errors:** 400 invalid pagination; 401 invalid token.

---

### GET `/api/communities/discover` - Discover communities

**Authentication:** Optional.

**Parameters:** `page`, `limit` (shared pagination); `topic` (defaults to `all`; one of `games`, `technology`, `entertainment`, `culture`, `education`, `sports`, `travel`, `business`, `lifestyle`, `discussion`, `other`).

**Success - 200 OK:**

- `featured`: up to six Community objects, prioritizing communities the authenticated user has not joined.
- `topics`: array of objects containing `id`, `label`, `count` and `communities` (up to four preview Community objects per topic).
- `communities`: paginated Community objects for the selected topic.
- `pagination`: shared pagination object.

Community objects use the same shape as the list endpoint. Rankings are based on total membership count descending, then name and ID ascending. Topics are inferred from community names and descriptions; a community may match multiple topics. This does not measure weekly visits or personal interests.

**Errors:** 400 invalid topic or pagination; 401 invalid token.

---

### POST `/api/communities` - Create community

**Authentication:** Required

**Request body:**

```json
{
  "name": "programming",
  "description": "Discuss programming",
  "iconUrl": "",
  "bannerUrl": ""
}
```

**Success — 201 Created**

```json
{
  "community": {
    "id": "6745abc12345678901234569",
    "name": "programming",
    "description": "Discuss programming",
    "creatorId": "6745abc12345678901234567",
    "iconUrl": "",
    "bannerUrl": "",
    "memberCount": 1,
    "isMember": true,
    "isModerator": true,
    "createdAt": "2026-11-26T12:00:00Z",
    "updatedAt": "2026-11-26T12:00:00Z"
  }
}
```

**Rules:**

- Required: name. Other fields optional. Name: 3–30 lowercase alphanumeric/underscore; description max 500.
- Creator becomes moderator and member atomically.

**Errors:** 400 invalid input; 401 unauthenticated; 409 duplicate name.

---

### GET `/api/communities/:id` — Get community

**Authentication:** Optional

**Parameters:**

- `id`: community ObjectId.

**Request body:** None.

**Success — 200 OK**

```json
{
  "community": {
    "id": "6745abc12345678901234569",
    "name": "programming",
    "description": "Discuss programming",
    "creatorId": "6745abc12345678901234567",
    "iconUrl": "",
    "bannerUrl": "",
    "memberCount": 2,
    "isMember": true,
    "isModerator": true,
    "createdAt": "2026-11-26T12:00:00Z",
    "updatedAt": "2026-11-26T12:00:00Z"
  }
}
```

**Errors:** 400 invalid ID; 401 invalid token; 404 community not found.

---

### GET `/api/users/me/communities` — List joined communities

**Authentication:** Required

**Request body:** None.

**Success — 200 OK**

```json
{
  "communities": [
    {
      "id": "6745abc12345678901234569",
      "name": "programming",
      "description": "Discuss programming",
      "creatorId": "6745abc12345678901234567",
      "iconUrl": "",
      "bannerUrl": "",
      "memberCount": 2,
      "isMember": true,
      "isModerator": true,
      "createdAt": "2026-11-26T12:00:00Z",
      "updatedAt": "2026-11-26T12:00:00Z"
    }
  ]
}
```

**Errors:** 401 unauthenticated.

---

### POST `/api/communities/:id/join` — Join community

**Authentication:** Required

**Parameters:**

- `id`: community ObjectId.

**Request body:** None.

**Success — 200 OK**

```json
{
  "community": {
    "id": "6745abc12345678901234569",
    "name": "programming",
    "description": "Discuss programming",
    "creatorId": "6745abc12345678901234567",
    "iconUrl": "",
    "bannerUrl": "",
    "memberCount": 2,
    "isMember": true,
    "isModerator": false,
    "createdAt": "2026-11-26T12:00:00Z",
    "updatedAt": "2026-11-26T12:00:00Z"
  }
}
```

**Rules:**

- Idempotent: repeated joins return current state without duplicate memberships.

**Errors:** 400 invalid ID; 401 unauthenticated; 404 community not found.

---

### DELETE `/api/communities/:id/join` — Leave community

**Authentication:** Required

**Parameters:**

- `id`: community ObjectId.

**Request body:** None.

**Success — 200 OK**

```json
{
  "community": {
    "id": "6745abc12345678901234569",
    "name": "programming",
    "description": "Discuss programming",
    "creatorId": "6745abc12345678901234567",
    "iconUrl": "",
    "bannerUrl": "",
    "memberCount": 1,
    "isMember": false,
    "isModerator": false,
    "createdAt": "2026-11-26T12:00:00Z",
    "updatedAt": "2026-11-26T12:00:00Z"
  }
}
```

**Rules:**

- Idempotent. Creator may leave and remains moderator.

**Errors:** 400 invalid ID; 401 unauthenticated; 404 community not found.

---

### GET `/api/search` — Search users or communities

**Authentication:** Optional

**Parameters:**

- `q`: required, nonempty trimmed text, max 100 characters (proposed).
- `type`: required, `users` or `communities`.
- `page`, `limit`: shared pagination.

**Request body:** None.

**Success — 200 OK**

```json
{
  "results": [
    {
      "id": "6745abc12345678901234567",
      "username": "seed_alice",
      "displayName": "Alice",
      "bio": "Learning web development",
      "avatarUrl": "",
      "createdAt": "2026-11-26T12:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

**Rules:**

- Case-insensitive search by username/displayName or community name; escape regex input. Sort by username/name then ID.
- For `type=communities`, results contains Community objects in the same shape as GET `/api/communities`; for `users`, public user objects as shown.

**Errors:** 400 invalid query; 401 invalid token.

---

### Shared community rules

`memberCount` counts Membership documents. `isMember` and `isModerator` are false for anonymous users. Moderator = community creator, regardless of membership. Register static `/me` routes before `/:id` where applicable.

## 3. Team 2 — Posts, feed and AI

### Shared post rules

- Only active posts are exposed. Inactive posts and their comments/votes are inaccessible through ordinary APIs.
- `score` is maintained by Team 3. `userVote` = 1, -1 or 0 (no vote/anonymous). `commentCount` counts active comments including replies.
- `canEdit` and `canDelete` = ownership; `canModerate` = community creator. All false for anonymous visitors.
- Title: trimmed, 3–300 characters; content max 40000; imageUrl HTTP(S) or empty. At least content or imageUrl required (proposed API rule).

### POST `/api/posts` — Create post

**Authentication:** Required

**Request body:**

```json
{
  "communityId": "6745abc12345678901234569",
  "title": "My first post",
  "content": "Hello everyone!",
  "imageUrl": ""
}
```

**Success — 201 Created**

```json
{
  "post": {
    "id": "6745abc12345678901234570",
    "authorId": "6745abc12345678901234567",
    "communityId": "6745abc12345678901234569",
    "author": {
      "id": "6745abc12345678901234567",
      "username": "seed_alice",
      "displayName": "Alice",
      "avatarUrl": ""
    },
    "community": {
      "id": "6745abc12345678901234569",
      "name": "programming",
      "iconUrl": ""
    },
    "title": "My first post",
    "content": "Hello everyone!",
    "imageUrl": "",
    "score": 0,
    "commentCount": 0,
    "userVote": 0,
    "status": "active",
    "canEdit": true,
    "canDelete": true,
    "canModerate": true,
    "createdAt": "2026-11-26T12:00:00Z",
    "updatedAt": "2026-11-26T12:00:00Z"
  }
}
```

**Rules:**

- Required: communityId, title; content/imageUrl as above.
- Community membership required (proposed). Server sets authorId, score=0, status=active and timestamps.

**Errors:** 400 invalid input; 401 unauthenticated; 403 not a member; 404 community not found.

---

### GET `/api/posts/:id` — Get post

**Authentication:** Optional

**Parameters:**

- `id`: post ObjectId.

**Request body:** None.

**Success — 200 OK**

```json
{
  "post": {
    "id": "6745abc12345678901234570",
    "authorId": "6745abc12345678901234567",
    "communityId": "6745abc12345678901234569",
    "author": {
      "id": "6745abc12345678901234567",
      "username": "seed_alice",
      "displayName": "Alice",
      "avatarUrl": ""
    },
    "community": {
      "id": "6745abc12345678901234569",
      "name": "programming",
      "iconUrl": ""
    },
    "title": "My first post",
    "content": "Hello everyone!",
    "imageUrl": "",
    "score": 2,
    "commentCount": 3,
    "userVote": 1,
    "status": "active",
    "canEdit": true,
    "canDelete": true,
    "canModerate": true,
    "createdAt": "2026-11-26T12:00:00Z",
    "updatedAt": "2026-11-26T12:00:00Z"
  }
}
```

**Errors:** 400 invalid ID; 401 invalid token; 404 missing/inactive post.

---

### PATCH `/api/posts/:id` — Edit post

**Authentication:** Required

**Parameters:**

- `id`: post ObjectId.

**Request body:**

```json
{
  "title": "Updated title",
  "content": "Hello everyone!",
  "imageUrl": ""
}
```

**Success — 200 OK**

```json
{
  "post": {
    "id": "6745abc12345678901234570",
    "authorId": "6745abc12345678901234567",
    "communityId": "6745abc12345678901234569",
    "author": {
      "id": "6745abc12345678901234567",
      "username": "seed_alice",
      "displayName": "Alice",
      "avatarUrl": ""
    },
    "community": {
      "id": "6745abc12345678901234569",
      "name": "programming",
      "iconUrl": ""
    },
    "title": "Updated title",
    "content": "Hello everyone!",
    "imageUrl": "",
    "score": 2,
    "commentCount": 3,
    "userVote": 1,
    "status": "active",
    "canEdit": true,
    "canDelete": true,
    "canModerate": true,
    "createdAt": "2026-11-26T12:00:00Z",
    "updatedAt": "2026-11-26T12:00:00Z"
  }
}
```

**Rules:**

- Author only. Update any of title, content, imageUrl; validate final post state. Ownership, community, score and status cannot be edited.

**Errors:** 400 invalid input; 401 unauthenticated; 403 not author; 404 missing/inactive post.

---

### DELETE `/api/posts/:id` — Delete or moderate post

**Authentication:** Required

**Parameters:**

- `id`: post ObjectId.

**Request body:** None.

**Success — 204 No Content** (no body).

**Rules:**

- Author or community creator only. Soft delete: author sets status=deleted; moderator removing another author’s post sets status=removed and removedBy to moderator ID. Preserve references.

**Errors:** 400 invalid ID; 401 unauthenticated; 403 forbidden; 404 missing/inactive post.

---

### GET `/api/feed` — Home feed

**Authentication:** Optional

**Parameters:**

- `sort`, `page`, `limit`: shared conventions.

**Request body:** None.

**Success — 200 OK**

```json
{
  "posts": [
    {
      "id": "6745abc12345678901234570",
      "authorId": "6745abc12345678901234567",
      "communityId": "6745abc12345678901234569",
      "author": {
        "id": "6745abc12345678901234567",
        "username": "seed_alice",
        "displayName": "Alice",
        "avatarUrl": ""
      },
      "community": {
        "id": "6745abc12345678901234569",
        "name": "programming",
        "iconUrl": ""
      },
      "title": "My first post",
      "content": "Hello everyone!",
      "imageUrl": "",
      "score": 2,
      "commentCount": 3,
      "userVote": 1,
      "status": "active",
      "canEdit": true,
      "canDelete": true,
      "canModerate": true,
      "createdAt": "2026-11-26T12:00:00Z",
      "updatedAt": "2026-11-26T12:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

**Rules:**

- Active posts from all communities (proposed).

**Errors:** 400 invalid parameters; 401 invalid token.

---

### GET `/api/communities/:id/posts` — Community posts

**Authentication:** Optional

**Parameters:**

- `id`: community ObjectId.
- `sort`, `page`, `limit`: shared conventions.

**Request body:** None.

**Success — 200 OK**

```json
{
  "posts": [
    {
      "id": "6745abc12345678901234570",
      "authorId": "6745abc12345678901234567",
      "communityId": "6745abc12345678901234569",
      "author": {
        "id": "6745abc12345678901234567",
        "username": "seed_alice",
        "displayName": "Alice",
        "avatarUrl": ""
      },
      "community": {
        "id": "6745abc12345678901234569",
        "name": "programming",
        "iconUrl": ""
      },
      "title": "My first post",
      "content": "Hello everyone!",
      "imageUrl": "",
      "score": 2,
      "commentCount": 3,
      "userVote": 1,
      "status": "active",
      "canEdit": true,
      "canDelete": true,
      "canModerate": true,
      "createdAt": "2026-11-26T12:00:00Z",
      "updatedAt": "2026-11-26T12:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

**Rules:**

- Active posts in specified community.

**Errors:** 400 invalid parameters; 401 invalid token; 404 resource not found.

---

### GET `/api/users/:id/posts` — User posts

**Authentication:** Optional

**Parameters:**

- `id`: user ObjectId.
- `sort`, `page`, `limit`: shared conventions.

**Request body:** None.

**Success — 200 OK**

```json
{
  "posts": [
    {
      "id": "6745abc12345678901234570",
      "authorId": "6745abc12345678901234567",
      "communityId": "6745abc12345678901234569",
      "author": {
        "id": "6745abc12345678901234567",
        "username": "seed_alice",
        "displayName": "Alice",
        "avatarUrl": ""
      },
      "community": {
        "id": "6745abc12345678901234569",
        "name": "programming",
        "iconUrl": ""
      },
      "title": "My first post",
      "content": "Hello everyone!",
      "imageUrl": "",
      "score": 2,
      "commentCount": 3,
      "userVote": 1,
      "status": "active",
      "canEdit": true,
      "canDelete": true,
      "canModerate": true,
      "createdAt": "2026-11-26T12:00:00Z",
      "updatedAt": "2026-11-26T12:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

**Rules:**

- Active posts by specified user.

**Errors:** 400 invalid parameters; 401 invalid token; 404 resource not found.

---

### POST `/api/posts/:id/summarize` — Summarize post

**Authentication:** Required

**Parameters:**

- `id`: post ObjectId.

**Request body:** None.

**Success — 200 OK**

```json
{
  "postId": "6745abc12345678901234570",
  "summary": "The author greets the community."
}
```

**Rules:**

- Summarize current title/content, not image. Do not store initially. Keep AI key server-side; rate-limit requests and treat content as data.

**Errors:** 400 invalid ID; 401 unauthenticated; 404 missing/inactive post; 429 rate limited; 502/503 AI unavailable.

---

## 4. Team 3 — Voting and comments

### Shared interaction rules

- Authentication required to vote/comment; community membership not required (proposed). Target post must be active.
- Comment content: trimmed, nonempty, max 10000 characters. `parentCommentId` is null for top-level comments.
- `commentCount` is derived from active comments and replies. Permission flags follow the post conventions. Deleted/removed comments have null author/authorId, placeholder content (`[deleted]`/`[removed]`), and all permission flags false. Preserve IDs, parent reference and timestamps; never expose original content.

### PUT `/api/posts/:id/vote` — Set or remove vote

**Authentication:** Required

**Parameters:**

- `id`: post ObjectId.

**Request body:**

```json
{
  "value": -1
}
```

**Success — 200 OK**

```json
{
  "postId": "6745abc12345678901234570",
  "score": 0,
  "userVote": -1
}
```

**Rules:**

- value: 1 upvote, -1 downvote, 0 remove. Repeating the same value is idempotent.
- Unique `(userId, postId)` index. Store only +1/-1; 0 deletes the Vote. Compute delta=new-old; update Vote and `$inc` Post.score in one transaction. Use conditional active-post write and retry transient/duplicate-key conflicts; coordinate with post moderation.
- Team 3 owns score writes; frontend serializes overlapping requests and reconciles score/userVote from response.

**Errors:** 400 invalid value/ID; 401 unauthenticated; 404 missing/inactive post.

---

### GET `/api/posts/:id/comments` — List comments

**Authentication:** Optional

**Parameters:**

- `id`: post ObjectId.

**Request body:** None.

**Success — 200 OK**

```json
{
  "comments": [
    {
      "id": "6745abc12345678901234571",
      "postId": "6745abc12345678901234570",
      "authorId": "6745abc12345678901234568",
      "parentCommentId": null,
      "author": {
        "id": "6745abc12345678901234568",
        "username": "seed_bob",
        "displayName": "Bob",
        "avatarUrl": ""
      },
      "content": "I prefer Python.",
      "status": "active",
      "canEdit": true,
      "canDelete": true,
      "canModerate": false,
      "createdAt": "2026-11-26T12:00:00Z",
      "updatedAt": "2026-11-26T12:00:00Z"
    }
  ]
}
```

**Rules:**

- Flat array including deleted/removed placeholders, ordered by createdAt ASC then ID ASC; frontend builds tree. No pagination in v1.

**Errors:** 400 invalid ID; 401 invalid token; 404 missing/inactive post.

---

### POST `/api/posts/:id/comments` — Create comment

**Authentication:** Required

**Parameters:**

- `id`: post ObjectId.

**Request body:**

```json
{
  "content": "I prefer Python."
}
```

**Success — 201 Created**

```json
{
  "comment": {
    "id": "6745abc12345678901234571",
    "postId": "6745abc12345678901234570",
    "authorId": "6745abc12345678901234568",
    "parentCommentId": null,
    "author": {
      "id": "6745abc12345678901234568",
      "username": "seed_bob",
      "displayName": "Bob",
      "avatarUrl": ""
    },
    "content": "I prefer Python.",
    "status": "active",
    "canEdit": true,
    "canDelete": true,
    "canModerate": false,
    "createdAt": "2026-11-26T12:00:00Z",
    "updatedAt": "2026-11-26T12:00:00Z"
  },
  "commentCount": 3
}
```

**Rules:**

- Server sets author and post references; parentCommentId=null.

**Errors:** 400 invalid content/ID; 401 unauthenticated; 404 missing/inactive post.

---

### POST `/api/comments/:id/replies` — Reply to comment

**Authentication:** Required

**Parameters:**

- `id`: parent comment ObjectId.

**Request body:**

```json
{
  "content": "I agree."
}
```

**Success — 201 Created**

```json
{
  "comment": {
    "id": "6745abc12345678901234572",
    "postId": "6745abc12345678901234570",
    "authorId": "6745abc12345678901234568",
    "parentCommentId": "6745abc12345678901234571",
    "author": {
      "id": "6745abc12345678901234568",
      "username": "seed_bob",
      "displayName": "Bob",
      "avatarUrl": ""
    },
    "content": "I agree.",
    "status": "active",
    "canEdit": true,
    "canDelete": true,
    "canModerate": false,
    "createdAt": "2026-11-26T12:00:00Z",
    "updatedAt": "2026-11-26T12:00:00Z"
  },
  "commentCount": 4
}
```

**Rules:**

- Resolve postId from parent; never accept arbitrary parent/post combination. Active parent and post required (proposed).

**Errors:** 400 invalid content/ID; 401 unauthenticated; 404 missing/inactive parent or post.

---

### PATCH `/api/comments/:id` — Edit comment

**Authentication:** Required

**Parameters:**

- `id`: comment ObjectId.

**Request body:**

```json
{
  "content": "Updated comment."
}
```

**Success — 200 OK**

```json
{
  "comment": {
    "id": "6745abc12345678901234571",
    "postId": "6745abc12345678901234570",
    "authorId": "6745abc12345678901234568",
    "parentCommentId": null,
    "author": {
      "id": "6745abc12345678901234568",
      "username": "seed_bob",
      "displayName": "Bob",
      "avatarUrl": ""
    },
    "content": "Updated comment.",
    "status": "active",
    "canEdit": true,
    "canDelete": true,
    "canModerate": false,
    "createdAt": "2026-11-26T12:00:00Z",
    "updatedAt": "2026-11-26T12:00:00Z"
  }
}
```

**Rules:**

- Author only; cannot modify parent, post or author.

**Errors:** 400 invalid content/ID; 401 unauthenticated; 403 forbidden; 404 missing/inactive comment or post.

---

### DELETE `/api/comments/:id` — Delete or moderate comment

**Authentication:** Required

**Parameters:**

- `id`: comment ObjectId.

**Request body:** None.

**Success — 200 OK**

```json
{
  "comment": {
    "id": "6745abc12345678901234571",
    "postId": "6745abc12345678901234570",
    "authorId": null,
    "parentCommentId": null,
    "author": null,
    "content": "[deleted]",
    "status": "deleted",
    "canEdit": false,
    "canDelete": false,
    "canModerate": false,
    "createdAt": "2026-11-26T12:00:00Z",
    "updatedAt": "2026-11-26T12:00:00Z"
  },
  "commentCount": 2
}
```

**Rules:**

- Author or community creator only. Soft delete as for posts; preserve descendants. Return sanitized placeholder and active comment count.

**Errors:** 400 invalid ID; 401 unauthenticated; 403 forbidden; 404 missing/inactive comment or post.

