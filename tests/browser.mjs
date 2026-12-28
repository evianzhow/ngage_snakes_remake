import { routes } from '../scripts/routes.js'
import { Run } from '../src/game.js'
import { wrap } from '../src/maps/grid.js'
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
  window.advance = (n) => {
    for (let i = 0; i < n; i++) {
      const current = callbacks
      callbacks = []
      t += 125
      current.forEach((fn) => fn(t))
    }
  }
})
const tick = (n) => p.evaluate((n) => window.advance(n), n)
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
  assert.equal(await read('#timer'), '01:15')
  await press('Space')
  // Predict keyboard timing with a separate model. Only keyboard and UI
  // events enter the browser, then the assertions read the rendered HUD.
  async function clear(index, route, countdown = true) {
    if (countdown) {
      await press('Enter')
      await p.keyboard.down('w')
      await tick(20)
    }
    const g = new Run(index)
    g.countdown = 0
    const controls = { 1: 'd', '-1': 'q', 2: 'e', '-2': 'a' }
    let ticks = 0,
      firstDrop = true,
      firstFlip = true
    const flush = async () => {
      if (ticks) await tick(ticks)
      ticks = 0
    }
    for (const [dir, n] of route || routes[index]) {
      if (g.ended) break
      let turn = wrap(dir - g.dir, g.dirs)
      if (turn > g.dirs / 2) turn -= g.dirs
      turn *= g.body[0].s
      if (turn) {
        await flush()
        await press(controls[turn])
        g.steer(turn)
      }
      for (let j = 0; j < n && !g.ended; j++) {
        const from = g.body[0]
        let flipped = g.flipping,
          dropped = g.dropping
        while (g.body[0] === from && !g.ended) {
          g.update(0.125)
          ticks++
        }
        if (flipped && (dropped ? firstDrop : firstFlip)) {
          await flush()
          const face = await read('#face')
          assert.ok(face.includes(g.body[0].s === -1 ? 'Underside' : 'Top'))
          await p.screenshot({ path: '.work/' + (dropped ? 'drop' : 'rim') + index + '.jpg' })
          if (dropped) firstDrop = false
          else firstFlip = false
        }
      }
    }
    await flush()
    await p.keyboard.up('w')
    console.log(g.level.name, await read('#progress'), await read('#score'))
    assert.equal(await read('#progress'), g.total + ' / ' + g.total)
    assert.equal(await read('h2'), 'Level clear')
    assert.equal(await read('#shields'), '◆◆◆')
  }
  await clear(
    0,
    [
      [0, 6],
      [3, 6],
      [0, 4],
      [1, 12],
      [2, 7],
    ],
    false,
  )
  assert.equal(await p.locator('.dialog .found').textContent(), 'N')
  await snap('cleared')
  for (const i of [2, 4]) {
    await click('menu')
    await click('levels')
    assert.equal(await p.locator('.sheet .found').textContent(), 'N')
    await click('level' + i)
    await clear(i)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
