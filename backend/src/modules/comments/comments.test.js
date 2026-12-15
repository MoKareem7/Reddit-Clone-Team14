import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import express from 'express'
import { MongoClient, ObjectId } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { createCommentStore } from './comment-store.js'
import { registerCommentRoutes } from './comment-route.js'

test('comment HTTP API with temporary MongoDB', async t => {
  const mongo = await MongoMemoryServer.create()
  const client = new MongoClient(mongo.getUri())
  let server
  t.after(async () => {
    if (server) await new Promise(resolve => server.close(resolve))
    await client.close()
    await mongo.stop()
  })
  const db = client.db('threads')
  const store = await createCommentStore(db)
  const [post, other, hidden, user] = Array.from({ length: 4 }, () => new ObjectId())
  const moderator = new ObjectId()
  const otherModerator = new ObjectId()
  const communityByPost = new Map([[String(post), 'first'], [String(other), 'second']])
  const creators = { first: moderator, second: otherModerator }
  const app = express()
  app.use(express.json())
  app.use((req, res, next) => {
    if (req.get('Authorization') === 'Bearer test') req.viewer = user
    if (req.get('Authorization') === 'Bearer mod') req.viewer = moderator
    if (req.get('Authorization') === 'Bearer otherMod') req.viewer = otherModerator
    next()
  })
  registerCommentRoutes(app, {
    store, verifiedUserId: req => req.viewer,
    authenticate: (req, res, next) => req.viewer ? next() : res.sendStatus(401),
    canModeratePost: (id, viewer) => creators[communityByPost.get(String(id))]?.equals(viewer),
    canAccessPost: (id, viewer) => id.equals(post) || id.equals(other) || (id.equals(hidden) && viewer?.equals(user))
  })
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const thread = id => '/api/posts/' + id + '/comments'
  const reply = id => '/api/comments/' + id + '/replies'
  async function request(path, body, status, auth = true, method = body === undefined ? 'GET' : 'POST') {
    const response = await fetch('http://127.0.0.1:' + server.address().port + path, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: auth ? 'Bearer ' + (auth === true ? 'test' : auth) : '' },
      body: JSON.stringify(body)
    })
    assert.equal(response.status, status)
    if (response.ok) return response.json()
  }
  assert.deepEqual(await request(thread(post), undefined, 200, false), [])
  const forged = { content: '  root  ', authorId: other, postId: other, parentCommentId: other }
  const root = await request(thread(post), forged, 201)
  assert.equal(root.content, 'root')
  assert.equal(root.authorId, String(user))
  assert.equal(root.postId, String(post))
  assert.equal(root.parentCommentId, null)
  assert.ok(Number.isFinite(Date.parse(root.createdAt)))
  assert.equal(root.createdAt, root.updatedAt)
  const second = await request(thread(post), { content: 'second' }, 201)
  const child = await request(reply(root._id), forged, 201)
  assert.equal(child.postId, String(post))
  assert.equal(child.authorId, String(user))
  const grandchild = await request(reply(child._id), { content: 'nested' }, 201)
  const sibling = await request(reply(root._id), { content: 'sibling' }, 201)
  await request(thread(other), { content: 'isolated' }, 201)
  // Force a timestamp tie so the ObjectId tie-breaker is exercised.
  await db.collection('comments').updateMany({ postId: post }, { $set: { createdAt: new Date(0) } })
  const tree = await request(thread(post), undefined, 200)
  assert.deepEqual(tree.map(c => c._id), [root._id, second._id])
  assert.deepEqual(tree[0].replies.map(c => c._id), [child._id, sibling._id])
  assert.deepEqual(tree[0].replies[0].replies.map(c => [c._id, c.replies]), [[grandchild._id, []]])
  assert.deepEqual(tree[1].replies, [])
  for (const path of [thread(post), reply(root._id)]) {
    for (const content of [undefined, null, 2, '  ']) await request(path, { content }, 400)
    await request(path, forged, 401, false)
  }
  for (const id of ['invalid', new ObjectId()]) {
    const status = id === 'invalid' ? 400 : 404
    await request(thread(id), undefined, status)
    await request(thread(id), forged, status)
    await request(reply(id), forged, status)
  }
  const privateRoot = await request(thread(hidden), forged, 201)
  await request(thread(hidden), undefined, 404, false)
  await request(thread(hidden), undefined, 200)
  // Simulate a post becoming inaccessible to this authenticated author.
  const inaccessible = new ObjectId()
  await db.collection('comments').updateOne({ _id: new ObjectId(privateRoot._id) }, { $set: { postId: inaccessible } })
  await request(reply(privateRoot._id), forged, 404)
  await request(thread(inaccessible), forged, 404)
  assert.equal(await db.collection('comments').countDocuments(), 7)

  await t.test('author edits and community moderation preserve the thread', async () => {
    const path = '/api/comments/' + root._id
    const moderation = '/api/comments/' + child._id + '/moderation'
    const edit = { content: '  updated root  ', authorId: moderator, postId: other }
    await request(path, edit, 401, false, 'PATCH')
    await request(path, { content: '  ' }, 400, true, 'PATCH')
    await request(path, edit, 403, 'mod', 'PATCH')
    await request(path, undefined, 403, 'mod', 'DELETE')
    await request('/api/comments/' + privateRoot._id, edit, 404, true, 'PATCH')
    await request('/api/comments/' + new ObjectId(), edit, 404, true, 'PATCH')
    const edited = await request(path, edit, 200, true, 'PATCH')
    assert.equal(edited.content, 'updated root')
    assert.equal(edited.authorId, String(user))
    assert.equal(edited.postId, String(post))
    assert.equal(edited.parentCommentId, null)
    assert.equal(edited.createdAt, new Date(0).toISOString())
    assert.ok(Date.parse(edited.updatedAt) >= Date.parse(root.updatedAt))
    await request(moderation, { removed: true, postId: other }, 403, 'otherMod', 'PATCH')
    await request(moderation, { removed: false }, 400, 'mod', 'PATCH')
    const removed = await request(moderation, { removed: true }, 200, 'mod', 'PATCH')
    const deleted = await request(path, undefined, 200, true, 'DELETE')
    assert.equal(removed.content, null)
    assert.equal(deleted.content, null)
    await request(path, edit, 409, true, 'PATCH')
    await request(path, undefined, 409, true, 'DELETE')
    await request('/api/comments/' + child._id, edit, 409, true, 'PATCH')
    await request(moderation, { removed: true }, 409, 'mod', 'PATCH')
    const [top] = await request(thread(post), undefined, 200, false)
    assert.deepEqual([top._id, top.status, top.content], [root._id, 'deleted', null])
    const [nested] = top.replies
    assert.deepEqual([nested._id, nested.parentCommentId, nested.status, nested.content],
      [child._id, root._id, 'removed', null])
    assert.equal(nested.replies[0]._id, grandchild._id)
    assert.equal(nested.replies[0].content, 'nested')
  })
})
