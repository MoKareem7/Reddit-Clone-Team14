import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import { startFixture } from '../../interaction-fixture.js'

let fixture, votes, posts
before(async () => {
  fixture = await startFixture()
  votes = fixture.db.collection('votes')
  posts = fixture.db.collection('posts')
})
after(async () => fixture?.close())
beforeEach(async () => {
  await votes.deleteMany({})
  await posts.updateMany({}, { $set: { score: 0 } })
})

function put(body, user = 0, id = fixture.post, status = 200) {
  return fixture.request('PUT', 'posts/' + id + '/vote', user, status, body)
}

async function score() {
  return (await posts.findOne({ _id: fixture.post })).score
}

test('sets, switches and clears votes idempotently', async () => {
  for (const value of [1, 1, -1, -1, 1, 0, 0, -1]) {
    assert.deepEqual(await put({ value }), { postId: String(fixture.post), userVote: value, score: value })
    assert.equal(await votes.countDocuments(), Math.abs(value))
    assert.equal(await score(), value)
  }
})

test('clearing affects only the authenticated voter and requested post', async () => {
  const { post, users, other } = fixture
  await put({ value: 1 })
  await put({ value: -1 }, 1)
  await put({ value: -1 }, 1, other)
  assert.deepEqual(await put({ value: 0, userId: users[0] }, 1), { postId: String(post), score: 1, userVote: 0 })
  assert.equal((await votes.findOne({ postId: post, userId: users[0] })).value, 1)
  assert.equal((await votes.findOne({ postId: other, userId: users[1] })).value, -1)
})

test('rejects invalid input, unauthenticated users, missing and inactive posts', async () => {
  const { post, users, hidden } = fixture
  for (const value of [undefined, '1', true, null, 2, -2, 0.5, [1]]) {
    await put({ value }, 0, post, 400)
  }
  await put({ value: 1 }, 0, 'bad-id', 400)
  await put({ value: 1, userId: users[0] }, null, post, 401)
  await put({ value: 1 }, 0, users[0], 404)
  await put({ value: 1 }, 0, hidden, 404)
  assert.equal(await votes.countDocuments(), 0)
  assert.equal(await score(), 0)
})

test('MongoDB enforces the unique user and post pair', async () => {
  const document = { postId: fixture.post, userId: fixture.users[0], value: 1 }
  await votes.insertOne({ ...document })
  await assert.rejects(votes.insertOne({ ...document }), { code: 11000, keyPattern: { userId: 1, postId: 1 } })
})

test('conflicting concurrent requests leave one consistent vote', async () => {
  await Promise.all(fixture.users.map((_, i) => put({ value: i % 2 ? 1 : -1 })))
  const rows = await votes.find({ postId: fixture.post }).toArray()
  assert.equal(rows.length, 1)
  assert.ok(rows[0].userId.equals(fixture.users[0]))
  assert.ok([1, -1].includes(rows[0].value))
  assert.equal(await score(), rows[0].value)
})

test('all concurrent voters contribute to the persisted score', async () => {
  const values = fixture.users.map((_, i) => i % 3 ? 1 : -1)
  const responses = await Promise.all(values.map((value, i) => put({ value }, i)))
  assert.deepEqual(responses.map(result => result.userVote), values)
  const rows = await votes.find({ postId: fixture.post }).toArray()
  assert.equal(rows.length, values.length)
  const stored = new Map(rows.map(row => [String(row.userId), row.value]))
  assert.deepEqual(fixture.users.map(user => stored.get(String(user))), values)
  assert.equal(await score(), values.reduce((sum, value) => sum + value, 0))
})
