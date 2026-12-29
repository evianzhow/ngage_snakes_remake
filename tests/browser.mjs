import { replay } from './replay.mjs'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('.work', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const p = await browser.newPage({ viewport: { width: 720, height: 450 } })
const errors = []
p.on('pageerror', (e) => {
  errors.push(e)
  console.error(e)
})
// Drive actual animation callbacks with a deterministic clock so software
// rasterization speed doesn't change when a steering key reaches the game.
await p.addInitScript(() => {
  let callbacks = [],
    t = 0
  window.requestAnimationFrame = (cb) => callbacks.push(cb)
  window.advance = (n, ms) => {
    for (let i = 0; i < n; i++) {
      const current = callbacks
      callbacks = []
      t += ms
      current.forEach((fn) => fn(t))
    }
  }
})
const tick = (n, ms = 125) => p.evaluate(([n, ms]) => window.advance(n, ms), [n, ms])
const press = (c) => p.keyboard.press(c)
const read = (s) => p.locator(s).textContent()
const click = (id) => p.locator('[data-do="' + id + '"]').evaluate((el) => el.click())
const snap = async (name) => {
  await tick(1)
  await p.screenshot({ path: '.work/' + name + '.jpg', quality: 94 })
}
try {
  await p.goto(process.env.URL || 'http://localhost:5173/')
  await p.waitForSelector('.menu', { state: 'attached' })
  await p.evaluate(() => document.fonts.ready)
  await tick(2)
  await click('sound')
  await click('help')
  await snap('guide')
  await press('Escape')
  await press('Enter')
  await snap('overview')
  assert.ok(await p.locator('#course-preview').isVisible())
  assert.ok(await p.locator('#hud').isHidden())
  await tick(25)
  await snap('wire')
  assert.ok(await p.locator('#course-preview').isHidden())
  assert.equal(await read('#callout strong'), '3')
  await press('ArrowLeft')
  await tick(10)
  await snap('mid')
  assert.equal(await read('#callout strong'), '1')
  await press('d')
  await p.keyboard.down('w')
  await tick(8)
  assert.equal(await read('#callout'), '')
  await press('Escape')
  await tick(6)
  assert.equal(await read('#timer'), '60')
  await press('Space')
  const turn = (d) => press({ 1: 'd', '-1': 'q', 2: 'e', '-2': 'a' }[d])
  await replay(0, turn, tick, read)
  await p.keyboard.up('w')
  await snap('cleared')
  await click('menu')
  await click('levels')
  assert.equal(await p.locator('.course:enabled').count(), 2)
  await click('scores')
  assert.match(await read('.rankings li'), /Initial/)
  await press('Escape')
  await click('level1')
  await press('Enter')
  await tick(20)
  await replay(1, turn, tick, read)
  await click('next')
  assert.match(await read('.preview-title'), /Triple Path/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
