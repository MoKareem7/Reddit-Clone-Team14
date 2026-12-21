import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startFixture } from '../interaction-fixture.js'

test('comment HTTP API', async t => {
  const fixture = await startFixture('comments')
  t.after(fixture.close)
  const { db, post, other, hidden, users, request, token } = fixture
  const thread = id => 'posts/' + id + '/comments'
  const reply = id => 'comments/' + id + '/replies'
  const path = thread(post)
  const forged = { content: '  root  ', postId: other, authorId: users[2], parentCommentId: other }
  assert.deepEqual(await request('GET', path, null, 200), { comments: [] })
  await request('GET', path, token(1, 1), 401)
  await request('GET', path, 'invalid', 401)
  const { comment: root, commentCount } = await request('POST', path, 1, 201, forged)
  assert.equal(commentCount, 1)
  assert.deepEqual(root, {
    id: root.id, postId: String(post), authorId: String(users[1]), parentCommentId: null,
    author: { id: String(users[1]), username: 'user1', displayName: 'Bob', avatarUrl: '' },
    content: 'root', status: 'active', canEdit: true, canDelete: true, canModerate: false,
    createdAt: root.createdAt, updatedAt: root.createdAt
  })
  assert.match(root.id, /^[a-f0-9]{24}$/)
  assert.equal(new Date(root.createdAt).toISOString(), root.createdAt)
  const { comment: second } = await request('POST', path, 1, 201, { content: 'second' })
  const { comment: child } = await request('POST', reply(root.id), 1, 201, forged)
  assert.equal(child.parentCommentId, root.id)
  assert.equal(child.postId, String(post))
  const nested = await request('POST', reply(child.id), 1, 201, { content: 'nested' })
  assert.equal(nested.commentCount, 4)
  const sibling = await request('POST', reply(root.id), 2, 201, { content: 'sibling' })
  await request('POST', thread(other), 1, 201, { content: 'isolated' })
  await db.collection('comments').updateMany({ postId: post }, { $set: { createdAt: new Date(0) } })
  const { comments } = await request('GET', path, 0, 200)
  assert.deepEqual(comments.map(row => row.id), [root.id, second.id, child.id, nested.comment.id, sibling.comment.id])
  assert.ok(comments.every(row => row.canModerate && !row.canEdit && !row.canDelete && !('replies' in row)))

  for (const url of [path, reply(root.id)]) {
    for (const content of [undefined, null, 2, '  ', 'a'.repeat(10001)]) {
      await request('POST', url, 1, 400, { content })
    }
    await request('POST', url, null, 401, forged)
  }
  for (const [id, status] of [['bad', 400], [users[0], 404], [hidden, 404]]) {
    await request('GET', thread(id), null, status)
    await request('POST', thread(id), 1, status, forged)
    await request('POST', reply(id), 1, status, forged)
  }
  const item = 'comments/' + root.id
  const edit = { content: '  edited  ', authorId: users[2], postId: other }
  await request('PATCH', item, null, 401, edit)
  await request('PATCH', item, 1, 400, { content: ' ' })
  await request('PATCH', item, 0, 403, edit)
  await request('DELETE', item, 2, 403)
  const updated = await request('PATCH', item, 1, 200, edit)
  assert.deepEqual(Object.keys(updated), ['comment'])
  assert.equal(updated.comment.authorId, root.authorId)
  assert.equal(updated.comment.content, 'edited')
  assert.equal(updated.comment.createdAt, new Date(0).toISOString())
  const removed = await request('DELETE', 'comments/' + child.id, 0, 200)
  const deleted = await request('DELETE', item, 1, 200)
  assert.equal(removed.commentCount, 4)
  assert.equal(deleted.commentCount, 3)
  for (const [row, status] of [[removed.comment, 'removed'], [deleted.comment, 'deleted']]) {
    assert.equal(row.content, '[' + status + ']')
    assert.equal(row.status, status)
    assert.equal(row.author, null)
    assert.equal(row.authorId, null)
    assert.deepEqual([row.canEdit, row.canDelete, row.canModerate], [false, false, false])
    await request('PATCH', 'comments/' + row.id, 1, 404, edit)
    await request('DELETE', 'comments/' + row.id, 0, 404)
    await request('POST', reply(row.id), 1, 404, forged)
  }
  const guest = await request('GET', path, null, 200)
  assert.deepEqual(guest.comments[0], deleted.comment)
  assert.deepEqual(guest.comments[2], removed.comment)
  assert.equal(guest.comments[3].parentCommentId, child.id)
  assert.equal(guest.comments[3].content, 'nested')
  assert.ok(guest.comments.every(row => !row.canEdit && !row.canDelete && !row.canModerate))
  // Profile comments: only the author's active comments, with post context
  const profile = await request('GET', 'users/' + users[1] + '/comments', null, 200)
  assert.deepEqual(profile.comments.map(row => row.content).sort(), ['isolated', 'nested', 'second'])
  assert.ok(profile.comments.every(row => row.authorId === String(users[1]) && row.post.id))
  const empty = await request('GET', 'users/' + users[3] + '/comments', null, 200)
  assert.deepEqual(empty, { comments: [] })
  await request('GET', 'users/bad/comments', null, 400)
  await db.collection('posts').updateOne({ _id: post }, { $set: { status: 'deleted' } })
  const afterDelete = await request('GET', 'users/' + users[1] + '/comments', null, 200)
  assert.deepEqual(afterDelete.comments.map(row => row.content), ['isolated'])
  await request('POST', reply(second.id), 1, 404, forged)
  await request('PATCH', 'comments/' + second.id, 1, 404, edit)
  await request('DELETE', 'comments/' + second.id, 1, 404)
})
