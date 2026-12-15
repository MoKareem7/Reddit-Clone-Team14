import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { after, before, beforeEach, test } from 'node:test'
import express from 'express'
import { MongoClient, ObjectId } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { registerVoteRoute } from '../vote-route.js'
import { createVoteStore } from '../vote-store.js'

const post = new ObjectId()
const hidden = new ObjectId()
const users = Array.from({ length: 24 }, () => new ObjectId())
const tokens = users.map(() => randomUUID())
let mongo, client, db, store, server, baseUrl

before(async () => {
  let uri = process.env.VOTES_TEST_MONGODB_URI
  if (!uri) {
    mongo = await MongoMemoryServer.create({ binary: {
      downloadDir: fileURLToPath(new URL('../node_modules/.cache/mongodb-binaries/', import.meta.url))
    } })
    uri = mongo.getUri()
  }
  client = await new MongoClient(uri).connect()
  db = client.db('votes_test_' + randomUUID().replaceAll('-', ''))
  store = await createVoteStore(db)

  const app = express()
  app.use(express.json())
  registerVoteRoute(app, {
    store,
    authenticate(req, res, next) {
      const index = tokens.indexOf(req.get('Authorization')?.replace(/^Bearer /, ''))
      if (index < 0) return res.sendStatus(401)
      req.user = { id: users[index] }
      next()
    },
    verifiedUserId: req => req.user.id,
    canAccessPost: (id, viewer) => id.equals(post) || (id.equals(hidden) && viewer.equals(users[1]))
  })
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  baseUrl = 'http://127.0.0.1:' + server.address().port
})

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve))
  try {
    await db?.dropDatabase()
  } finally {
    await client?.close()
    await mongo?.stop()
  }
})

beforeEach(async () => { await db.collection('postVotes').deleteMany({}) })

function put(body, user = 0, id = post) {
  return fetch(baseUrl + '/api/posts/' + id + '/vote', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokens[user] },
    body: JSON.stringify(body)
  })
}

async function vote(value, user = 0, id = post) {
  const res = await put({ value }, user, id)
  assert.equal(res.status, 200)
  return res.json()
}

test('sets, switches and clears votes idempotently', async () => {
  for (const value of [1, 1, -1, -1, 1, 0, 0, -1]) {
    assert.deepEqual(await vote(value), { postId: post.toHexString(), viewerVote: value, score: value })
    assert.equal(await db.collection('postVotes').countDocuments(), Math.abs(value))
  }
})

test('clearing affects only the verified viewer on the requested post', async () => {
  await vote(1)
  await vote(-1, 1)
  await vote(-1, 1, hidden)
  const result = await put({ value: 0, userId: users[0] }, 1)
  assert.equal(result.status, 200)
  assert.deepEqual(await result.json(), { postId: post.toHexString(), score: 1, viewerVote: 0 })
  assert.equal((await store.readScore(post, users[0])).viewerVote, 1)
  assert.equal((await store.readScore(hidden, users[1])).viewerVote, -1)
})

test('rejects invalid input, unauthenticated users, missing and inaccessible posts', async () => {
  for (const body of [{}, { value: '1' }, { value: true }, { value: null }, { value: 2 },
    { value: -2 }, { value: 0.5 }, [{ value: 1 }]]) {
    assert.equal((await put(body)).status, 400)
  }
  assert.equal((await put({ value: 1 }, 0, 'bad-id')).status, 400)
  assert.equal((await put({ value: 1, userId: users[0] }, -1)).status, 401)
  assert.equal((await put({ value: 1 }, 0, new ObjectId())).status, 404)
  assert.equal((await put({ value: 1, userId: users[1] }, 0, hidden)).status, 404)
  assert.equal(await db.collection('postVotes').countDocuments(), 0)
  assert.equal((await vote(1, 1, hidden)).viewerVote, 1)
  assert.equal((await store.readScore(post)).score, 0)
})

test('MongoDB enforces a unique post and user pair', async () => {
  const collection = db.collection('postVotes')
  const document = { postId: post, userId: users[0], value: 1 }
  await collection.insertOne({ ...document })
  await assert.rejects(collection.insertOne({ ...document }), {
    code: 11000, keyPattern: { postId: 1, userId: 1 }
  })
})

test('conflicting simultaneous requests by one user leave one consistent vote', async () => {
  await Promise.all(users.map((_, i) => vote(i % 2 ? 1 : -1)))
  const rows = await db.collection('postVotes').find({ postId: post }).toArray()
  assert.equal(rows.length, 1)
  assert.ok(rows[0].userId.equals(users[0]))
  assert.ok([1, -1].includes(rows[0].value))
  assert.deepEqual(await store.readScore(post, users[0]), {
    postId: post, score: rows[0].value, viewerVote: rows[0].value
  })
})

test('simultaneous votes by distinct users all contribute to the score', async () => {
  const values = users.map((_, i) => i % 3 ? 1 : -1)
  const responses = await Promise.all(values.map((value, i) => vote(value, i)))
  assert.deepEqual(responses.map(result => result.viewerVote), values)
  const rows = await db.collection('postVotes').find({ postId: post }).toArray()
  assert.equal(rows.length, users.length)
  const stored = new Map(rows.map(row => [row.userId.toHexString(), row.value]))
  assert.deepEqual(users.map(user => stored.get(user.toHexString())), values)
  assert.deepEqual(await store.readScore(post), {
    postId: post, score: values.reduce((sum, value) => sum + value, 0), viewerVote: 0
  })
})
