import assert from 'node:assert/strict'
import test from 'node:test'
import { ObjectId } from 'mongodb'
import { createVoteStore } from '../vote-store.js'

// MongoDB may resolve racing upserts internally. Force the client-visible
// duplicate-key path as a complement to the real concurrent HTTP tests.
test('retries a vote-pair duplicate with the same desired state', async () => {
  const postId = new ObjectId()
  const userId = new ObjectId()
  const writes = []
  const collection = {
    async createIndex() {},
    async updateOne(...args) {
      writes.push(args)
      if (writes.length === 1) {
        throw Object.assign(new Error('duplicate vote'), {
          code: 11000, keyPattern: { postId: 1, userId: 1 }
        })
      }
    },
    aggregate() {
      return { toArray: async () => [{ score: -1, viewerVote: -1 }] }
    }
  }
  const store = await createVoteStore({ collection: () => collection })
  assert.deepEqual(await store.setVote(postId, userId, -1), { postId, score: -1, viewerVote: -1 })
  const expected = [{ postId, userId }, { $set: { value: -1 } }, { upsert: true }]
  assert.deepEqual(writes, [expected, expected])
})
