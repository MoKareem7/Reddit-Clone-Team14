import mongoose from 'mongoose'
import Vote from './vote.model.js'
import Post from '../posts/post.model.js'
import { fail } from '../../shared/middleware/interactions.js'

export async function setVote(postId, userId, value) {
  await Vote.init()
  const filter = { userId, postId }
  for (let attempt = 0; ; attempt++) {
    try {
      // withTransaction retries transient failures. A competing insert can also
      // raise a duplicate key, which needs a fresh transaction and snapshot.
      return await mongoose.connection.transaction(async session => {
        const previous = await Vote.findOne(filter).session(session)
        const delta = value - (previous?.value ?? 0)
        const post = await Post.findOneAndUpdate(
          { _id: postId, status: 'active' }, { $inc: { score: delta } },
          { session, returnDocument: 'after', timestamps: false }
        )
        if (!post) fail(404, 'Post not found')
        if (delta && value === 0) await Vote.deleteOne(filter, { session })
        else if (delta) await Vote.updateOne(filter, { $set: { value } }, { upsert: true, session })
        return { postId: post.id, score: post.score, userVote: value }
      })
    } catch (error) {
      if (error.code !== 11000 || attempt >= 4) throw error
    }
  }
}
