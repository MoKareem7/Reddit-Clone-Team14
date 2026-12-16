import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'
import app from '../app.js'
import Vote from './votes/vote.model.js'

export async function startFixture(moduleName = 'votes') {
  const require = createRequire(new URL('./' + moduleName + '/package.json', import.meta.url))
  const { MongoMemoryReplSet } = require('mongodb-memory-server-core')
  const downloadDir = fileURLToPath(new URL('./votes/node_modules/.cache/mongodb-binaries/', import.meta.url))
  const mongo = await MongoMemoryReplSet.create({ binary: { downloadDir }, replSet: { count: 1 } })
  const previousSecret = process.env.JWT_SECRET
  const secret = randomUUID()
  process.env.JWT_SECRET = secret
  let server
  async function close() {
    if (server?.listening) await new Promise(resolve => server.close(resolve))
    await mongoose.disconnect()
    await mongo.stop()
    if (previousSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previousSecret
  }

  try {
    await mongoose.connect(mongo.getUri('interaction_tests'))
    await Vote.init()
    const db = mongoose.connection.db
    const users = Array.from({ length: 24 }, () => new mongoose.Types.ObjectId())
    await db.collection('users').insertMany(users.map((_id, index) => ({
      _id, username: 'user' + index, displayName: ['Alice', 'Bob'][index] ?? 'User ' + index,
      email: index + '@example.test', passwordHash: 'private', avatarUrl: ''
    })))
    const { insertedId: communityId } = await db.collection('communities').insertOne({ creatorId: users[0] })
    const posts = ['active', 'active', 'removed'].map(status => ({
      _id: new mongoose.Types.ObjectId(), status, communityId, score: 0, authorId: users[0]
    }))
    await db.collection('posts').insertMany(posts)
    const [post, other, hidden] = posts.map(row => row._id)
    function token(index, expires = Math.floor(Date.now() / 1000) + 600) {
      const parts = [{ alg: 'HS256', typ: 'JWT' }, { userId: users[index], exp: expires }]
      const data = parts.map(part => Buffer.from(JSON.stringify(part)).toString('base64url')).join('.')
      return data + '.' + createHmac('sha256', secret).update(data).digest('base64url')
    }
    server = app.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const origin = 'http://127.0.0.1:' + server.address().port
    async function request(method, path, user, status, body) {
      const headers = { 'Content-Type': 'application/json' }
      if (user !== null) headers.Authorization = 'Bearer ' + (typeof user === 'string' ? user : token(user))
      const response = await fetch(origin + '/api/' + path, { method, headers, body: JSON.stringify(body) })
      const data = await response.json()
      assert.equal(response.status, status, method + ' ' + path + ' ' + JSON.stringify(data))
      if (status >= 400) {
        const codes = { 400: 'VALIDATION_ERROR', 401: 'UNAUTHENTICATED', 403: 'FORBIDDEN', 404: 'NOT_FOUND' }
        assert.equal(data.error.code, codes[status])
        assert.ok(data.error.message)
      }
      return data
    }
    return { db, users, post, other, hidden, origin, token, request, close }
  } catch (error) {
    await close()
    throw error
  }
}
