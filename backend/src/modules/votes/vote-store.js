export async function createVoteStore(db) {
  const votes = db.collection('postVotes')
  const key = { postId: 1, userId: 1 }
  await votes.createIndex(key, { unique: true })

  async function readScore(postId, userId = null) {
    const [totals] = await votes.aggregate([
      { $match: { postId } },
      { $group: {
        _id: null,
        score: { $sum: '$value' },
        viewerVote: { $sum: { $cond: [{ $eq: ['$userId', userId] }, '$value', 0] } }
      } }
    ]).toArray()

    return { postId, score: totals?.score ?? 0, viewerVote: totals?.viewerVote ?? 0 }
  }

  async function setVote(postId, userId, value) {
    if (![1, -1, 0].includes(value)) throw new RangeError('Invalid vote value')
    const filter = { postId, userId }
    if (value === 0) {
      await votes.deleteOne(filter)
    } else {
      // A competing insert may win after our upsert matched no document.
      // Retry the upsert so a concurrent clear between attempts is safe too.
      for (;;) {
        try {
          await votes.updateOne(filter, { $set: { value } }, { upsert: true })
          break
        } catch (error) {
          if (error.code !== 11000 || error.keyPattern?.postId !== 1 ||
              error.keyPattern?.userId !== 1) throw error
        }
      }
    }
    return readScore(postId, userId)
  }

  return { readScore, setVote }
}
