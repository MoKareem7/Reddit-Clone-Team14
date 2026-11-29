export async function createCommentStore(db) {
  const comments = db.collection('comments')
  await comments.createIndex({ postId: 1, createdAt: 1, _id: 1 })

  return {
    findComment(id) {
      return comments.findOne({ _id: id }, { projection: { postId: 1, authorId: 1, status: 1 } })
    },
    async create(postId, authorId, parentCommentId, content) {
      const now = new Date()
      const comment = { postId, authorId, parentCommentId, content, createdAt: now, updatedAt: now }
      const { insertedId } = await comments.insertOne(comment)
      return { ...comment, _id: insertedId }
    },
    updateActive(id, authorId, changes) {
      const filter = { _id: id, status: { $in: [null, 'active'] } }
      if (authorId) filter.authorId = authorId
      return comments.findOneAndUpdate(filter, {
        $set: changes, $currentDate: { updatedAt: true }
      }, { returnDocument: 'after' })
    },
    async thread(postId) {
      const rows = await comments.find({ postId }).sort({ createdAt: 1, _id: 1 }).toArray()
      const nodes = new Map(rows.map(row => [row._id.toHexString(), { ...row, replies: [] }]))
      const roots = []
      for (const node of nodes.values()) {
        if (node.parentCommentId === null) roots.push(node)
        else nodes.get(node.parentCommentId.toHexString()).replies.push(node)
      }
      return roots
    }
  }
}

