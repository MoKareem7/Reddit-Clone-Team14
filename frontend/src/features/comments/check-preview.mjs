import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  const page = await browser.newPage({ viewport: { width: 320, height: 720 } })
  const records = []
  let failLoad = true, failWrite = true, conflict = false, hold = false, release
  function add(content, parentCommentId = null, authorId = 'user') {
    const now = new Date().toISOString()
    const item = { _id: String(records.length + 1), postId: 'a', authorId, content, parentCommentId, createdAt: now, updatedAt: now }
    records.push(item)
    return item
  }
  function tree(parent = null) {
    return records.filter(r => r.parentCommentId === parent).map(r => ({ ...r, replies: tree(r._id) }))
  }
  await page.route('https://fonts.googleapis.com/**', route => route.abort())
  await page.route('**/api/**', async route => {
    const req = route.request()
    const [, , resource, id, operation] = new URL(req.url()).pathname.split('/')
    if (req.method() === 'GET') {
      if (hold || failLoad) await new Promise(resolve => { release = resolve })
      if (failLoad) {
        failLoad = false
        return route.fulfill({ status: 500 })
      }
      return route.fulfill({ json: id === 'a' ? tree() : [] })
    }
    if (failWrite) {
      failWrite = false
      return route.fulfill({ status: 500 })
    }
    const body = req.postDataJSON()
    if (req.method() === 'POST') {
      return route.fulfill({ status: 201, json: add(body.content, resource === 'posts' ? null : id) })
    }
    const row = records.find(r => r._id === id)
    if (conflict || req.method() === 'DELETE' || operation === 'moderation') {
      row.content = null
      row.status = !conflict && req.method() === 'DELETE' ? 'deleted' : 'removed'
      if (conflict) { conflict = false; return route.fulfill({ status: 409 }) }
      if (operation) assert.deepEqual(body, { removed: true })
    } else row.content = body.content
    return route.fulfill({ json: row })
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
  await article('Edited').getByText('Remove').click()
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

