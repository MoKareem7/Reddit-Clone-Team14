import Comment from './comment.model.js'
import Post from '../posts/post.model.js'
import Community from '../communities/community.model.js'
import { fail } from '../../shared/middleware/interactions.js'

export const active = { status: { $in: ['active', null] } }

export async function activeComment(id) {
  const comment = await Comment.findOne({ _id: id, ...active })
  if (!comment) fail(404, 'Comment not found')
  return comment
}

export async function postContext(postId, viewer) {
  const post = await Post.findOne({ _id: postId, status: 'active' }).select('communityId')
  if (!post) fail(404, 'Post not found')
  const moderator = viewer && await Community.exists({ _id: post.communityId, creatorId: viewer._id })
  return { viewerId: viewer?.id, moderator: Boolean(moderator) }
}

export async function serialize(rows, context) {
  const visible = rows.filter(row => row.status === 'active')
  await Comment.populate(visible, { path: 'authorId', select: 'username displayName avatarUrl' })
  return rows.map(row => {
    const shown = row.status === 'active'
    const user = shown ? row.authorId : null
    const owns = Boolean(user && user.id === context.viewerId)
    return {
      id: row.id, postId: String(row.postId), authorId: user?.id ?? null,
      parentCommentId: row.parentCommentId?.toString() ?? null,
      author: user ? { id: user.id, username: user.username,
        displayName: user.displayName, avatarUrl: user.avatarUrl } : null,
      content: shown ? row.content : '[' + row.status + ']',
      status: row.status, canEdit: owns, canDelete: owns, canModerate: shown && context.moderator,
      createdAt: row.createdAt, updatedAt: row.updatedAt
    }
  })
}

export async function result(row, context, includeCount = true) {
  const [comment] = await serialize([row], context)
  if (!includeCount) return { comment }
  const commentCount = await Comment.countDocuments({ postId: row.postId, ...active })
  return { comment, commentCount }
}
