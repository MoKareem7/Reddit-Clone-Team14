import Comment from './comment.model.js'
import { active, activeComment, postContext, result, serialize } from './comment-store.js'
import { authenticate, checkId, fail } from '../../shared/middleware/interactions.js'

function content(req) {
  const text = req.body?.content
  if (typeof text !== 'string' || !text.trim() || text.trim().length > 10000) {
    fail(400, 'Comment must contain 1 to 10000 characters')
  }
  return text.trim()
}

export function registerCommentRoutes(app) {
  const thread = '/api/posts/:id/comments'
  const item = '/api/comments/:id'
  app.get(thread, authenticate, checkId, async (req, res) => {
    const postId = req.params.id
    const context = await postContext(postId, req.user)
    const rows = await Comment.find({ postId }).sort({ createdAt: 1, _id: 1 })
    res.json({ comments: await serialize(rows, context) })
  })

  async function create(req, res, parent = null) {
    const postId = parent?.postId ?? req.params.id
    const context = await postContext(postId, req.user)
    const row = await Comment.create({
      postId, authorId: req.user._id, parentCommentId: parent?._id ?? null, content: content(req)
    })
    res.status(201).json(await result(row, context))
  }
  app.post(thread, authenticate, checkId, (req, res) => create(req, res))
  app.post(item + '/replies', authenticate, checkId, async (req, res) => {
    await create(req, res, await activeComment(req.params.id))
  })

  async function update(req, res) {
    const row = await activeComment(req.params.id)
    const context = await postContext(row.postId, req.user)
    const owns = row.authorId.equals(req.user._id)
    const deleting = req.method === 'DELETE'
    if (!owns && !(deleting && context.moderator)) fail(403, 'Permission denied')
    const changes = deleting
      ? { status: owns ? 'deleted' : 'removed', removedBy: owns ? null : req.user._id }
      : { content: content(req) }
    const updated = await Comment.findOneAndUpdate(
      { _id: row._id, ...active }, { $set: changes }, { returnDocument: 'after' }
    )
    if (!updated) fail(404, 'Comment not found')
    res.json(await result(updated, context, deleting))
  }
  app.patch(item, authenticate, checkId, update)
  app.delete(item, authenticate, checkId, update)
}
