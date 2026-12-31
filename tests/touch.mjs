import { replay } from './replay.mjs'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'

mkdirSync('.work', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const portrait = { width: 390, height: 844 }
const landscape = { width: 844, height: 390 }
const p = await browser.newPage({ hasTouch: true, viewport: portrait })
const errors = []
p.on('pageerror', (e) => errors.push(e))
// Only control the clock. Play through the rendered UI using touch events.
await p.addInitScript(() => {
  let t = 0,
    callbacks = []
  window.requestAnimationFrame = (fn) => callbacks.push(fn)
  window.advance = (frames, ms) => {
    while (frames-- > 0) {
      t += ms
      callbacks.splice(0).forEach((fn) => fn(t))
    }
  }
})
const tick = (frames, ms = 100) => p.evaluate(([n, ms]) => window.advance(n, ms), [frames, ms])
const button = (id) => p.locator('[data-do="' + id + '"]')
const read = (selector) => p.locator(selector).textContent()
async function tap(id) {
  if (id === 'left' || id === 'right') {
    const { width, height } = p.viewportSize()
    return p.touchscreen.tap(width * (id === 'left' ? 0.22 : 0.78), height * 0.55)
  }
  const target = button(id)
  await target.evaluate((el) => el.scrollIntoView({ block: 'nearest', behavior: 'instant' }))
  const box = await target.boundingBox()
  assert.ok(box, id + ' must be on screen')
  await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
}
async function checkLock(active) {
  for (const id of ['slow', 'fast']) {
    assert.equal(await button(id).getAttribute('aria-pressed'), String(id === active))
    assert.equal(await button(id).locator('.lock').isVisible(), id === active)
  }
}
async function start(id) {
  await tap(id)
  await tick(1)
  assert.ok(await p.locator('#course-preview').isVisible())
  await tap('left') // Skip the preview without steering.
  if (id === 'start') {
    assert.deepEqual(await p.locator('.steer-tip b').allTextContents(), ['Tap left', 'Tap right'])
    assert.match(await read('#lesson-help'), /No swiping/)
    await tap('right')
    await tick(32)
    assert.ok(await p.locator('.lesson').isVisible())
    await tap('tutorial-next')
  }
  assert.equal(await p.locator('.lesson').count(), 0)
  await tick(19, 125)
  assert.equal(await read('#callout strong'), '1')
  assert.equal(await p.locator('.touch button:enabled').count(), 0)
  await tap('right')
  if (id === 'level6') await tap('sharpL')
  await tap('fast')
  await checkLock('')
  await tap('slow')
  await checkLock('')
  await tick(1, 125)
  assert.equal(await read('#callout'), '')
  assert.equal(await p.locator('.touch button:disabled').count(), 0)
  await checkLock('')
}
const turn = (d) => tap({ 1: 'right', '-1': 'left', 2: 'sharpR', '-2': 'sharpL' }[d])
try {
  await p.goto(process.env.URL || 'http://localhost:5173/')
  await p.waitForSelector('.menu', { state: 'attached' })
  await p.evaluate(() => document.fonts.ready)
  await tick(2)
  await tap('sound')
  await start('start')
  assert.equal(await p.locator('.touch button').count(), 2)
  await tap('fast')
  await checkLock('fast')
  await tap('fast')
  await checkLock('')
  await tap('slow')
  await checkLock('slow')
  await tap('fast')
  await checkLock('fast')
  await tick(9, 125)
  assert.equal(await read('#score'), '000200')
  await p.setViewportSize(landscape)
  await checkLock('fast')
  await tap('pause')
  assert.ok(await p.locator('.touch').isHidden())
  await tap('resume')
  await checkLock('fast')
  await tap('pause')
  await start('retry')
  await tap('slow')
  await tick(9, 125)
  assert.equal(await read('#score'), '000000')
  await tick(8, 125)
  assert.equal(await read('#score'), '000200')
  await tap('slow')
  await checkLock('')
  console.log('Speed, lock switching, rotation, pause, resume and restart passed')

  await tap('pause')
  await p.setViewportSize(portrait)
  await start('retry')
  await replay(0, turn, tick, read)
  await tap('menu')
  await p.reload()
  await p.waitForSelector('.menu', { state: 'attached' })
  await tap('levels')
  await start('level6')
  for (const size of [portrait, landscape]) {
    await p.setViewportSize(size)
    const ids = ['sharpL', 'slow', 'fast', 'sharpR']
    let edge = 0
    for (const id of ids) {
      const box = await button(id).boundingBox()
      assert.ok(box && box.x >= edge && box.y + box.height <= size.height)
      assert.equal(box.height, box.width)
      assert.equal(await button(id).evaluate((el) => getComputedStyle(el).borderRadius), '50%')
      edge = box.x + box.width
    }
    assert.ok(edge <= size.width)
  }

  await tap('fast')
  await checkLock('fast')
  // Resizing clears WebGL's drawing buffer. Repaint at the same game time.
  await p.waitForFunction(
    () => {
      const stage = document.querySelector('#stage')
      return stage.width > stage.height
    },
    null,
    { polling: 50 },
  )
  await tick(1, 0)
  await p.screenshot({ path: '.work/hex-touch.png' })
  await tap('fast')
  await replay(6, turn, tick, read)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
