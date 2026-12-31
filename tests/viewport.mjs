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
          '.menu button, .acknowledgements :is(a, button, p), .lesson :is(header, .steer-tip, button), .touch button, #tools button, .record, h1, .preview-title, #preview-hint, .stock img, .readings, #callout, .clock, .reservoirs',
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
  const name = 'Nokia N-GAGE Snakes 3D Remake'
  assert.equal(await p.title(), name + ' | Play Online')
  assert.ok(await p.getByRole('heading', { name, exact: true }).isVisible())
  assert.equal(await p.locator('link[rel="canonical"]').getAttribute('href'),
    'https://blog.evianzhow.com/ngage_snakes_remake/')
  const fallback = await b.newPage({ javaScriptEnabled: false })
  await fallback.goto(p.url())
  assert.ok(await fallback.getByRole('heading', { name, exact: true }).isVisible())
  assert.ok(await fallback.getByText(/12 stages/).isVisible())
  await fallback.close()
  await snap('landscape', 844, 390)
  await snap('small', 568, 320)
  assert.ok(await p.locator('h1 img').evaluate((el) => el.naturalWidth > 0))
  await p.keyboard.press('ArrowUp')
  assert.equal(await p.locator(':focus').getAttribute('data-do'), 'credits')
  await p.keyboard.press('Enter')
  await snap('credits-landscape', 568, 320)
  const credits = p.locator('.acknowledgements')
  assert.match(await credits.textContent(), /Snakes 3D Remake/)
  assert.match(await credits.innerText(), /IOMO.*Nokia/)
  assert.match(await credits.innerText(), /Achraf Rad/)
  assert.equal(await credits.locator('a').count(), 2)
  await p.keyboard.press('ArrowDown')
  assert.match(await p.locator(':focus').getAttribute('href'), /Manual/)
  await p.keyboard.press('ArrowDown')
  assert.equal(await p.locator(':focus').getAttribute('href'), 'https://raddev.itch.io/n-snakes')
  await p.keyboard.press('Escape')
  await snap('portrait', 375, 667)
  const tap = async (id) => {
    const { x, y, width, height } = await p.locator('[data-do="' + id + '"]').boundingBox()
    await p.touchscreen.tap(x + width / 2, y + height / 2)
  }
  await tap('credits')
  await snap('credits-portrait', 320, 568)
  await tap('back')
  assert.ok(await p.locator('.menu').isVisible())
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
  const resolution = () => p.locator('#stage').evaluate((el) => el.width)
  const menuWidth = await resolution()
  await click('start')
  assert.ok((await resolution()) > menuWidth)
  await snap('overview-portrait', 390, 844)
  assert.equal(await p.locator('.stock').getAttribute('aria-label'), '3 lives')
  const lives = p.locator('.stock img')
  assert.equal(await lives.count(), 3)
  assert.ok(await lives.evaluateAll((icons) => icons.every((icon) => icon.naturalWidth > 0)))
  await snap('overview-landscape', 844, 390)
  await p.touchscreen.tap(422, 195)
  await snap('turn-portrait', 320, 568)
  await snap('turn-landscape', 568, 320)
  await tap('tutorial-next')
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
