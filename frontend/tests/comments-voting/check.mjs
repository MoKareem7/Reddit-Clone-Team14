import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { startFixture } from '../../../backend/src/modules/interaction-fixture.js'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const fixture = await startFixture()
const { db, users, post, hidden } = fixture
let browser, vite
try {
  vite = await createServer({
    root: fileURLToPath(new URL('../../', import.meta.url)),
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify('/api') },
    server: { host: '127.0.0.1', port: 0, proxy: { '/api': fixture.origin } },
  })
  await vite.listen()
  const origin = vite.resolvedUrls.local[0].slice(0, -1)
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  const pages = []
  for (const index of [0, 1]) {
    const page = await browser.newPage()
    const userId = users[index]
    await page.route('**/fixture', async route => {
      const record = await db.collection('posts').findOne({ _id: post })
      const vote = await db.collection('votes').findOne({ postId: post, userId })
      await route.fulfill({ json: {
        token: fixture.token(index), viewerId: String(userId),
        post: { postId: String(post), score: record.score, userVote: vote?.value ?? 0 }
      } })
    })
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
  const { comments } = await (await b.request.get(origin + path)).json()
  const denied = await b.request.delete(origin + '/api/comments/' + comments[1].id, {
    headers: { Authorization: 'Bearer ' + fixture.token(2) }
  })
  assert.equal(denied.status(), 403)
  await button(article(a, 'Child'), 'Remove').click()
  await article(a, '[removed]').waitFor()
  await a.reload()
  await article(a, '[deleted]').waitFor()
  await article(a, '[removed]').waitFor()
  await article(a, 'Grandchild').waitFor()
  const guest = await browser.newContext()
  const { comments: rows } = await (await guest.request.get(origin + path)).json()
  assert.deepEqual(rows.map(row => row.content), ['[deleted]', '[removed]', 'Grandchild'])
  assert.equal(rows[1].parentCommentId, rows[0].id)
  assert.equal(rows[2].parentCommentId, rows[1].id)
  assert.equal((await guest.request.get(origin + '/api/posts/' + hidden + '/comments')).status(), 404)
  console.log('Two-user browser, Express and MongoDB integration passed')
} finally {
  await browser?.close()
  await vite?.close()
  await fixture.close()
}
