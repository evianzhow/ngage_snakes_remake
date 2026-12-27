import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('.work', { recursive: true })
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ hasTouch: true, viewport: { width: 844, height: 390 } })
  p.on('pageerror', (e) => console.error(e))
  await p.addInitScript(() => {
    let cb
    window.requestAnimationFrame = (fn) => (cb = fn)
    window.tick = () => cb(100)
  })
  const snap = async (id, w, h) => {
    await p.setViewportSize({ width: w, height: h })
    await p.waitForTimeout(150)
    await p.evaluate(() => window.tick())
    await p.screenshot({ path: '.work/' + id + '.jpg', quality: 92 })
    const info = await p.evaluate(() => {
      const stage = document.querySelector('#stage').getBoundingClientRect()
      const outside = Array.from(
        document.querySelectorAll(
          '.menu button, .touch button, #tools button, .record, h1, .preview-title, #preview-hint, .vitals, #callout, .score',
        ),
      )
        .filter((el) => {
          const r = el.getBoundingClientRect()
          return r.x < 0 || r.y < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1
        })
        .map((el) => el.outerHTML.slice(0, 45))
      return { w: stage.width, h: stage.height, outside }
    })
    console.log(id, info)
    assert.deepEqual(info, { w, h, outside: [] })
  }
  const click = (id) => p.locator('[data-do="' + id + '"]').evaluate((el) => el.click())
  const read = (id) => p.locator('[data-do="' + id + '"]').textContent()
  await p.goto(process.env.URL || 'http://localhost:5173/')
  await p.waitForSelector('.menu', { state: 'attached' })
  await p.evaluate(() => document.fonts.ready)
  await snap('landscape', 844, 390)
  await snap('small', 568, 320)
  await snap('portrait', 375, 667)
  await click('settings')
  assert.equal(await read('hints'), 'Toast hints Off')
  await click('hints')
  assert.equal(await read('hints'), 'Toast hints On')
  assert.equal(await read('bind-left-0'), 'Q')
  assert.equal(await read('bind-right-0'), 'D')
  await click('bind-left-0')
  await p.keyboard.press('d')
  assert.equal(await read('bind-right-0'), 'Q')
  await click('bind-left-0')
  await p.keyboard.press('j')
  await click('bind-pause-0')
  await p.keyboard.press('u')
  await snap('config', 390, 844)
  await p.reload()
  await p.waitForSelector('.menu', { state: 'attached' })
  await click('settings')
  assert.equal(await read('hints'), 'Toast hints On')
  assert.equal(await read('bind-left-0'), 'J')
  await click('done')
  await click('start')
  await snap('overview-portrait', 390, 844)
  await snap('overview-landscape', 844, 390)
  await p.touchscreen.tap(422, 195)
  await snap('touch', 390, 844)
  await snap('rotated', 844, 390)
  await p.keyboard.press('u')
  assert.equal(await p.locator('h2').textContent(), 'Paused')
  await click('settings')
  await snap('settings-landscape', 844, 390)
  await click('defaults')
  assert.equal(await read('hints'), 'Toast hints Off')
  assert.equal(await read('bind-left-0'), 'Q')
  await click('done')
  await p.keyboard.press('Space')
  assert.equal(await p.locator('body').getAttribute('class'), 'playing play')
  await snap('rotated-back', 320, 568)
} finally {
  await b.close()
}
