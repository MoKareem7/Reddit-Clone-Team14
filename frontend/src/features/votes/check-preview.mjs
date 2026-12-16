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
  const page = await browser.newPage()
  let release, fail = false
  const values = []
  await page.route('**/api/posts/preview/vote', async route => {
    assert.equal(route.request().method(), 'PUT')
    const { value } = route.request().postDataJSON()
    values.push(value)
    if (values.length === 1) await new Promise(resolve => { release = resolve })
    if (fail) return route.fulfill({ status: 500, body: '' })
    await route.fulfill({ json: { postId: 'preview', score: 12 + value, userVote: value } })
  })
  await page.route('https://fonts.googleapis.com/**', route => route.abort())
  await page.goto(server.resolvedUrls.local[0] + 'src/features/votes/preview.html')
  const up = page.getByRole('button', { name: 'Upvote' }).first()
  const down = page.getByRole('button', { name: 'Downvote' }).first()
  await page.keyboard.press('Tab')
  assert.ok(await up.evaluate(el => el === document.activeElement))
  await page.keyboard.press('Enter')
  await page.waitForSelector('[aria-busy="true"]')
  await page.getByRole('button', { name: 'Downvote' }).last().dispatchEvent('click')
  while (!release) await new Promise(resolve => setTimeout(resolve, 10))
  release()
  async function confirmed(score, label) {
    await page.waitForFunction(([s, l]) => [...document.querySelectorAll('[role=group]')].every(g =>
      g.getAttribute('aria-busy') === 'false' && g.textContent.trim() === 'Score ' + s &&
      (g.querySelector('[aria-pressed=true]')?.getAttribute('aria-label') ?? null) === l), [score, label])
  }
  await confirmed(13, 'Upvote')
  const color = () => up.evaluate(b => getComputedStyle(b).backgroundColor)
  const light = await color()
  await page.getByText('Switch theme').click()
  await page.waitForFunction(c => getComputedStyle(document.querySelector('[aria-label=Upvote]')).backgroundColor !== c, light)
  await down.focus()
  await page.keyboard.press('Space')
  await confirmed(11, 'Downvote')
  await down.click()
  await confirmed(12, null)
  await down.click()
  await confirmed(11, 'Downvote')
  fail = true
  await up.click()
  await page.getByRole('alert').waitFor()
  await confirmed(11, 'Downvote')
  await page.getByRole('checkbox').uncheck()
  await up.click()
  await page.getByText('Sign in to vote.').waitFor()
  assert.deepEqual(values, [1, -1, 0, -1, 1])
  console.log('Voting UI browser checks passed')
} finally {
  await browser?.close()
  await server.close()
}
