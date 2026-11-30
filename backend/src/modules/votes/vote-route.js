import { ObjectId } from 'mongodb'

function asObjectId(value) {
  if (value instanceof ObjectId) return value
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value)
    ? new ObjectId(value)
    : null
}

export function registerVoteRoute(app, { store, authenticate, verifiedUserId, canAccessPost }) {
  app.put('/api/posts/:id/vote', authenticate, async (req, res, next) => {
    try {
      const userId = asObjectId(verifiedUserId(req))
      if (!userId) return res.status(401).json({ error: 'Authentication required' })

      const postId = asObjectId(req.params.id)
      const value = req.body?.value
      if (!postId || ![1, -1, 0].includes(value)) {
        return res.status(400).json({ error: 'Expected a post ObjectId and a vote of 1, -1 or 0' })
      }
      if (!await canAccessPost(postId, userId)) {
        return res.status(404).json({ error: 'Post not found' })
      }
      res.json(await store.setVote(postId, userId, value))
    } catch (error) {
      next(error)
    }
  })
}
