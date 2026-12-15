import assert from 'node:assert/strict'
import test from 'node:test'
import Vote from '../vote.model.js'
import { setVote } from '../vote-store.js'
import { startFixture } from '../../interaction-fixture.js'

test('a duplicate vote rolls back the score before retrying', async t => {
  const { close, db, post, users } = await startFixture()
  t.after(close)
  const write = t.mock.method(Vote, 'updateOne')
  write.mock.mockImplementationOnce(() => {
    throw Object.assign(new Error('Duplicate vote'), { code: 11000 })
  })
  const result = await setVote(String(post), users[0], -1)
  assert.deepEqual(result, { postId: String(post), score: -1, userVote: -1 })
  assert.equal(write.mock.callCount(), 2)
  assert.equal(await db.collection('votes').countDocuments(), 1)
  assert.equal((await db.collection('posts').findOne({ _id: post })).score, -1)
})
