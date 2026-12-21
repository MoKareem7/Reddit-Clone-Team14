import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await createServer({ define: { 'import.meta.env.VITE_API_URL': JSON.stringify('/api') }, server: { host: '127.0.0.1', port: 0 } })
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  const page = await browser.newPage({ viewport: { width: 320, height: 720 } })
  const records = []
  let failLoad = true, failWrite = true, conflict = false, hold = false, release
  function add(content, parentCommentId = null, authorId = 'user') {
    const now = new Date().toISOString()
    const item = { id: String(records.length + 1), status: 'active', postId: 'a', authorId, content, parentCommentId, createdAt: now, updatedAt: now }
    records.push(item)
    return item
  }
  function serialize(row) {
    const active = row.status === 'active'
    const owns = active && row.authorId === 'user'
    return { ...row, authorId: active ? row.authorId : null,
      author: active ? { id: row.authorId, username: row.authorId, displayName: '', avatarUrl: '' } : null,
      canEdit: owns, canDelete: owns, canModerate: active }
  }
  function count() {
    return records.filter(row => row.status === 'active').length
  }
  await page.route('https://fonts.googleapis.com/**', route => route.abort())
  await page.route(url => url.pathname.startsWith('/api/'), async route => {
    const req = route.request()
    const [, , resource, id] = new URL(req.url()).pathname.split('/')
    if (req.method() === 'GET') {
      if (hold || failLoad) await new Promise(resolve => { release = resolve })
      if (failLoad) {
        failLoad = false
        return route.fulfill({ status: 500 })
      }
      return route.fulfill({ json: { comments: id === 'a' ? records.map(serialize) : [] } })
    }
    if (failWrite) {
      failWrite = false
      return route.fulfill({ status: 500 })
    }
    const body = req.postDataJSON()
    if (req.method() === 'POST') {
      return route.fulfill({ status: 201, json: { comment: serialize(add(body.content, resource === 'posts' ? null : id)), commentCount: count() } })
    }
    const row = records.find(record => record.id === id)
    if (req.method() === 'DELETE') {
      row.status = conflict || row.authorId !== 'user' ? 'removed' : 'deleted'
      row.content = '[' + row.status + ']'
      if (conflict) {
        conflict = false
        return route.fulfill({ status: 404 })
      }
      return route.fulfill({ json: { comment: serialize(row), commentCount: count() } })
    }
    assert.equal(req.method(), 'PATCH')
    row.content = body.content
    return route.fulfill({ json: { comment: serialize(row) } })
  })
  const button = name => page.getByRole('button', { name, exact: true })
  const text = value => page.getByText(value, { exact: true })
  const article = value => page.locator('article').filter({ has: text(value) })
  async function unblock() {
    for (let i = 0; !release && i < 100; i++) await new Promise(resolve => setTimeout(resolve, 10))
    assert.ok(release)
    release()
    release = undefined
  }
  await page.goto(server.resolvedUrls.local[0] + 'src/features/comments/preview.html')
  await text('Loading comments…').waitFor()
  await unblock()
  await button('Retry').click()
  await text('No comments yet.').waitFor()
  const draft = page.getByLabel('Your comment')
  await draft.fill('  ')
  assert.ok(await button('Post comment').isDisabled())
  await draft.fill('<b>First</b>')
  await draft.press('Tab')
  await page.keyboard.press('Enter')
  await text('Could not save your change. Try again.').waitFor()
  assert.equal(await draft.inputValue(), '<b>First</b>')
  await button('Post comment').click()
  async function reply(parent, content) {
    await article(parent).getByText('Reply', { exact: true }).click()
    await page.getByLabel('Your reply').fill(content)
    await button('Post reply').click()
    await text(content).waitFor()
  }
  await reply('<b>First</b>', 'Child')
  await reply('Child', 'Grandchild')
  await article('Child').getByText('Edit').click()
  await page.getByLabel('Edit comment').fill('Edited')
  await button('Save changes').click()
  await article('Edited').waitFor()
  add('Other user comment', null, 'other')
  await button('Switch viewer').click()
  await button('Sign in to comment').click()
  await article('Other user comment').getByText('Remove').click()
  await text('[removed]').waitFor()
  await article('<b>First</b>').getByText('Delete').click()
  await text('[deleted]').waitFor()
  await text('Grandchild').waitFor()
  conflict = true
  await article('Grandchild').getByText('Delete').click()
  await page.waitForFunction(() => document.querySelectorAll('article p')[2]?.textContent === '[removed]')
  await button('Switch viewer').click()
  await text('[deleted]').waitFor()
  assert.equal(await button('Reply').count(), 0)
  await button('Sign in to comment').click()
  await text('[deleted]').waitFor()
  const light = await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor)
  await button('Dark theme').click()
  await page.waitForFunction(c => getComputedStyle(document.body).backgroundColor !== c, light)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  hold = true
  await button('Switch post').click()
  await text('Loading comments…').waitFor()
  await page.waitForFunction(() => !document.querySelector('article'))
  // The delayed empty response from B must never replace A's tree.
  while (!release) await new Promise(resolve => setTimeout(resolve, 10))
  hold = false
  await button('Switch post').click()
  await text('[deleted]').waitFor()
  await unblock()
  await text('[deleted]').waitFor()
  console.log('Comments preview checks passed')
} finally {
  await browser?.close()
  await server.close()
}
