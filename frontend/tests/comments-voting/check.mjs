import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { createVoteStore } from '../../../backend/src/modules/votes/vote-store.js'
import { registerVoteRoute } from '../../../backend/src/modules/votes/vote-route.js'
import { createCommentStore } from '../../../backend/src/modules/comments/comment-store.js'
import { registerCommentRoutes } from '../../../backend/src/modules/comments/comment-route.js'

const require = createRequire(new URL('../../../backend/src/modules/comments/package.json', import.meta.url))
const express = require('express')
const { MongoClient, ObjectId } = require('mongodb')
const { MongoMemoryServer } = require('mongodb-memory-server-core')
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const mongo = await MongoMemoryServer.create()
const client = new MongoClient(mongo.getUri())
let browser, vite, server
try {
  const db = client.db('integration')
  const [alice, bob, first, second, post, privatePost] = Array.from({ length: 6 }, () => new ObjectId())
  await db.collection('communities').insertMany([{ _id: first, creator: alice }, { _id: second, creator: bob }])
  await db.collection('posts').insertMany([{ _id: post, community: first, public: true }, { _id: privatePost, community: second, public: false }])
  const sessions = new Map([[randomUUID(), alice], [randomUUID(), bob]])
  const app = express()
  app.use(express.json())
  app.use((req, res, next) => {
    req.viewer = sessions.get(req.headers.cookie?.match(/session=([\w-]+)/)?.[1])
    next()
  })
  async function canModeratePost(id, viewer) {
    const stored = await db.collection('posts').findOne({ _id: id })
    return Boolean(stored && viewer && await db.collection('communities').findOne({ _id: stored.community, creator: viewer }))
  }
  const adapters = {
    authenticate: (req, res, next) => req.viewer ? next() : res.sendStatus(401),
    verifiedUserId: req => req.viewer?.toHexString(),
    canAccessPost: async (id, viewer) => (await db.collection('posts').findOne({ _id: id }))?.public || await canModeratePost(id, viewer),
    canModeratePost,
  }
  const votes = await createVoteStore(db)
  registerVoteRoute(app, { ...adapters, store: votes })
  registerCommentRoutes(app, { ...adapters, store: await createCommentStore(db) })
  app.get('/fixture', async (req, res) => res.json({
    post: await votes.readScore(post, req.viewer), viewerId: req.viewer || null,
    names: { [alice]: 'Alice', [bob]: 'Bob' }, canModerate: await canModeratePost(post, req.viewer),
  }))
  vite = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), server: { middlewareMode: true, hmr: false } })
  app.use(vite.middlewares)
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  const pages = []
  for (const token of sessions.keys()) {
    const context = await browser.newContext()
    await context.addCookies([{ name: 'session', value: token, url: origin }])
    const page = await context.newPage()
    await page.route('https://fonts.googleapis.com/**', route => route.abort())
    await page.goto(origin + '/tests/comments-voting/index.html')
    pages.push(page)
  }
  const [a, b] = pages
  const button = (page, name) => page.getByRole('button', { name, exact: true })
  async function state(page, score, selected) {
    await page.waitForFunction(([s, label]) => {
      const group = document.querySelector('[aria-label="Post vote"]')
      return group?.textContent.trim() === 'Score ' + s &&
        (group.querySelector('[aria-pressed=true]')?.ariaLabel ?? null) === label
    }, [score, selected])
  }
  await button(b, 'Upvote').click()
  await state(b, 1, 'Upvote')
  for (const [label, score, selected] of [['Upvote', 2, 'Upvote'], ['Downvote', 0, 'Downvote'], ['Downvote', 1, null]]) {
    await button(a, label).click()
    await state(a, score, selected)
    await button(a, 'Post detail').click()
    await state(a, score, selected)
    await a.reload()
    await state(a, score, selected)
    await button(a, 'Feed').click()
  }
  await button(a, 'Post detail').click()
  await button(b, 'Post detail').click()
  await b.getByLabel('Your comment').fill('Parent')
  await button(b, 'Post comment').click()
  const article = (page, content) => page.locator('article').filter({ has: page.locator('p').and(page.getByText(content, { exact: true })) })
  await button(article(b, 'Parent'), 'Edit').click()
  await b.getByLabel('Edit comment').fill('Edited parent')
  await button(b, 'Save changes').click()
  for (const [parent, child] of [['Edited parent', 'Child'], ['Child', 'Grandchild']]) {
    await button(article(b, parent), 'Reply').click()
    await b.getByLabel('Your reply').fill(child)
    await button(b, 'Post reply').click()
  }
  await article(b, 'Grandchild').waitFor()
  await button(article(b, 'Edited parent'), 'Delete').click()
  await article(b, '[deleted]').waitFor()
  await a.reload()
  await article(a, 'Child').getByText('Bob').waitFor()
  const path = '/api/posts/' + post + '/comments'
  const tree = await (await b.request.get(origin + path)).json()
  const childId = tree[0].replies[0]._id
  const denied = await b.request.patch(origin + '/api/comments/' + childId + '/moderation', { data: { removed: true } })
  assert.equal(denied.status(), 403)
  await button(article(a, 'Child'), 'Remove').click()
  await article(a, '[removed]').waitFor()
  await a.reload()
  await article(a, '[deleted]').waitFor()
  await article(a, '[removed]').waitFor()
  await article(a, 'Grandchild').waitFor()
  const guest = await browser.newContext()
  const [root] = await (await guest.request.get(origin + path)).json()

  assert.equal(root.content, null)
  assert.equal(root.replies[0].content, null)
  assert.equal(root.replies[0].replies[0].content, 'Grandchild')
  assert.equal((await guest.request.get(origin + '/api/posts/' + privatePost + '/comments')).status(), 404)
  console.log('Two-user browser, Express and MongoDB integration passed')
} finally {
  await browser?.close()
  await vite?.close()
  if (server) await new Promise(resolve => server.close(resolve))
  await client.close()
  await mongo.stop()
}
