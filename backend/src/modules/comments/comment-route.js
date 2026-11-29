import { ObjectId } from 'mongodb'

function objectId(value) {
  const hex = value?.toHexString?.() ?? value
  return typeof hex === 'string' && /^[a-f0-9]{24}$/i.test(hex) ? new ObjectId(hex) : null
}

export function registerCommentRoutes(app, { store, authenticate, verifiedUserId, canAccessPost, canModeratePost }) {
  function handle(operation) {
    return async (req, res, next) => {
      try {
        const writing = operation !== 'read'
        const viewer = objectId(verifiedUserId(req))
        if (writing && !viewer) return res.status(401).json({ error: 'Authentication required' })
        const id = objectId(req.params.id)
        if (!id) return res.status(400).json({ error: 'Invalid ObjectId' })
        const content = req.body?.content
        if (['create', 'reply', 'edit'].includes(operation) && (typeof content !== 'string' || !content.trim())) {
          return res.status(400).json({ error: 'Comment content is required' })
        }
        if (['edit', 'delete', 'moderate'].includes(operation)) {
          const comment = await store.findComment(id)
          if (!comment || !await canAccessPost(comment.postId, viewer)) {
            return res.status(404).json({ error: 'Comment not found' })
          }
          const moderation = operation === 'moderate'
          const allowed = moderation
            ? await canModeratePost(comment.postId, viewer)
            : comment.authorId.equals(viewer)
          if (!allowed) return res.status(403).json({ error: 'Permission denied' })
          if (moderation && req.body?.removed !== true) {
            return res.status(400).json({ error: 'Expected removed: true' })
          }
          const changes = operation === 'edit'
            ? { content: content.trim() }
            : { status: moderation ? 'removed' : 'deleted', content: null }
          const result = await store.updateActive(id, moderation ? null : viewer, changes)
          if (!result) return res.status(409).json({ error: 'Comment is no longer active' })
          return res.json(result)
        }
        let postId = id
        let parentId = null
        if (operation === 'reply') {
          const parent = await store.findComment(id)
          if (!parent) return res.status(404).json({ error: 'Parent not found' })
          postId = parent.postId
          parentId = id
        }
        if (!await canAccessPost(postId, viewer)) return res.status(404).json({ error: 'Post not found' })
        if (!writing) return res.json(await store.thread(postId))
        res.status(201).json(await store.create(postId, viewer, parentId, content.trim()))
      } catch (error) {
        next(error)
      }
    }
  }
  app.post('/api/posts/:id/comments', authenticate, handle('create'))
  app.post('/api/comments/:id/replies', authenticate, handle('reply'))
  app.patch('/api/comments/:id', authenticate, handle('edit'))
  app.delete('/api/comments/:id', authenticate, handle('delete'))
  app.patch('/api/comments/:id/moderation', authenticate, handle('moderate'))
  app.get('/api/posts/:id/comments', handle('read'))
}

