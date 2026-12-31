import * as T from 'three'
import { readFileSync } from 'node:fs'
import { at, geometry } from '../src/maps/format.js'
import { point } from '../src/maps/grid.js'
import { initialView, frameCamera } from '../src/editor/camera.js'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { parse } from '../src/maps/library.js'

mkdirSync('.work', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const desktop = { width: 1120, height: 720 }
const p = await browser.newPage({ hasTouch: true, viewport: desktop })
if (process.env.STANDALONE) {
  await p.route('**/standalone.html', (route) =>
    route.fulfill({ path: 'Snake-3D-Remake.html', contentType: 'text/html' }),
  )
}
const errors = []
p.on('pageerror', (e) => {
  errors.push(e)
  console.error(e)
})
p.on('dialog', (dialog) => dialog.accept())
await p.addInitScript(() => {
  let time = 0,
    queue = []
  window.requestAnimationFrame = (fn) => queue.push(fn)
  window.advance = (n, step = 125) => {
    while (n-- > 0) {
      time += step
      queue.splice(0).forEach((fn) => fn(time))
    }
  }
})
const tick = (n) => p.evaluate((n) => window.advance(n), n)
const cmd = (name) => '[data-cmd="' + name + '"]'
const brush = (code) => '[data-brush="' + code + '"]'

const read = (s) => p.locator(s).textContent({ timeout: 30000 })

const snapshot = (name) => p.screenshot({ path: '.work/' + name + '.png' })
async function center(s) {
  const target = p.locator(s).first()
  await target.evaluate((el) => el.scrollIntoView({ block: 'nearest' }), undefined, {
    timeout: 30000,
  })
  const b = await target.boundingBox()
  assert.ok(b, s)
  return [b.x + b.width / 2, b.y + b.height / 2]
}
const tap = async (s) => p.touchscreen.tap(...(await center(s)))
const click = (id) => tap(cmd(id))
const fill = (s, text) =>
  p.locator(s).evaluate((el, text) => {
    el.value = text
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, text)
async function home() {
  await p.goto(
    process.env.STANDALONE
      ? 'http://localhost/standalone.html'
      : process.env.URL || 'http://localhost:5173/',
  )
  await p.waitForSelector('.menu', { state: 'attached' })
  await p.evaluate(() => document.fonts.ready)
  await tick(1)
  await tap('[data-do=creator]')
}
async function flip(to) {
  await click(to)
  await tick(5)
  assert.equal(await p.locator('.viewport').getAttribute('data-face'), to)
}
const board = p.locator('canvas.map-board')
const square = geometry({ version: 2, topology: 'infinite', grid: 'square', size: 10 })
const hex = geometry({ version: 2, topology: 'infinite', grid: 'hex', size: 10 })
async function project(level, q, r, side = 1, view = initialView(side)) {
  const box = await board.boundingBox()
  const camera = new T.PerspectiveCamera(27, 1, 0.1, 1000)
  frameCamera(camera, view, level, box.width, box.height)
  const [x, z] = point({ q, r }, level.hex)
  const projected = new T.Vector3(x, 0, z).project(camera)
  return [box.x + ((1 + projected.x) * box.width) / 2, box.y + ((1 - projected.y) * box.height) / 2]
}
async function place(level, q, r, side = 1) {
  await p.touchscreen.tap(...(await project(level, q, r, side)))
  await tick(1)
}
async function drag(dx, dy) {
  const box = await board.boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await p.mouse.move(x - dx / 2, y - dy / 2)
  await p.mouse.down()
  await p.mouse.move(x + dx / 2, y + dy / 2, { steps: 6 })
  await p.mouse.up()
  await tick(5)
}
async function exported() {
  const download = p.waitForEvent('download')
  await click('export')
  const result = await download
  const file = await result.path()
  return { file, name: result.suggestedFilename(), map: parse(readFileSync(file, 'utf8')) }
}
async function clear() {
  await tick(1)
  await p.touchscreen.tap(150, 180)
  if (await p.locator('.lesson').isVisible()) await tap('[data-do=tutorial-next]')
  await tick(32)
  assert.equal(await read('.dialog h2'), 'Map clear')
  assert.equal(await p.locator('#evolve').getAttribute('aria-valuenow'), '0')
  await tap('[data-do=creator]')
}
try {
  await home()
  await snapshot('map-library')
  await click('originals')
  assert.equal(await p.locator('.map-item').count(), 12)
  await tap('[data-index="5"] [data-cmd=copy]')
  await tick(2)
  await snapshot('map-desktop')
  await tap('summary')
  const { name, map: original } = await exported()
  assert.equal(name, '06-snaking.json')
  assert.deepEqual(original, parse(readFileSync('src/maps/campaign/' + name, 'utf8')))
  assert.equal(original.paths.length, 10)
  assert.equal(original.topology, 'infinite')
  await tap('[data-rule-action=add]')
  assert.equal((await exported()).map.paths.length, 11)
  await click('undo')
  assert.deepEqual((await exported()).map, original)
  await tap('summary')
  await click('bottom')
  await tick(1)
  // Halfway through the 350 ms pitch the board is exactly edge-on.
  await p.evaluate(() => window.advance(1, 175))
  await snapshot('map-edge-on')
  await p.evaluate(() => window.advance(1, 175))
  assert.equal(await p.locator('.viewport').getAttribute('data-face'), 'bottom')
  await snapshot('map-underside')
  await flip('top')
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
    [568, 320],
  ]) {
    await p.setViewportSize({ width, height })
    await tick(1)
    await snapshot('map-' + width)
    assert.deepEqual(
      await p.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            '.editing header button,.editing header input,.drawing button,.map-board',
          ),
        )
          .filter((el) => {
            const b = el.getBoundingClientRect()
            return b.left < 0 || b.top < 0 || b.bottom > innerHeight + 1 || b.right > innerWidth + 1
          })
          .map((el) => el.outerHTML.slice(0, 60)),
      ),
      [],
    )
  }
  await p.setViewportSize(desktop)
  await click('back')
  await click('saved')
  await fill('#new-name', 'Square playtest')
  await fill('#map-size', '10')
  await tap('[type=submit]')
  async function targetOne() {
    await tap('summary')
    await p.locator('[data-rule=target]').evaluate((el) => {
      el.value = '1'
      el.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await tap('summary')
  }
  await targetOne()
  await click('test')
  assert.match(await read('[role=status]'), /Add an Energy-Up/)
  // A normal drag must only orbit, leaving the board unpainted.
  const { height } = await board.boundingBox()
  await drag(0.12 * height, 0.58 * height)
  assert.equal(await read('.counts'), 'Under · 0 food')
  const view = initialView()
  view.pitch -= 0.58 * Math.PI
  view.yaw -= 0.12 * 2 * Math.PI
  await p.mouse.click(...(await project(square, -1, -2, -1, view)))
  await tick(1)
  assert.deepEqual((await exported()).map.sites, [[4, 3, 1]])
  await click('undo')
  await drag(-0.12 * height, -0.58 * height)
  assert.equal(await read('.counts'), 'Top · 0 food')
  await click('reset')
  await click('paint')
  await p.mouse.move(...(await project(square, -3, -2)))
  await p.mouse.down()
  await p.mouse.move(...(await project(square, 4, -2)), { steps: 3 })
  await p.mouse.up()
  assert.equal(await read('.counts'), 'Top · 8 food')
  await click('undo')
  assert.equal(await read('.counts'), 'Top · 0 food')
  await click('redo')
  assert.equal(await read('.counts'), 'Top · 8 food')
  await click('undo')
  await click('orbit')
  for (const [code, coords] of [
    ['#', '-2,0'],
    ['x', '-1,1'],
    ['O', '3,0'],
    ['>', '0,-1'],
    ['*', '0,-1'],
  ]) {
    await tap(brush(code))
    await place(square, ...coords.split(',').map(Number))
  }
  await flip('bottom')
  await tap(brush('L'))
  await place(square, 0, -1, -1)
  await click('save')
  assert.equal(await read('.state'), 'Saved')
  const { map, file } = await exported()
  assert.equal(at(map, 0, 0, -1), '>')
  assert.deepEqual(map.sites, [[5, 4, 0]])
  assert.equal(at(map, 1, 0, -1), 'L')
  assert.equal(at(map, 1, 3, 0), 'O')
  assert.equal(at(map, 0, 3, 0), 'O')
  assert.equal(at(map, 0, -2, 0), '#')
  assert.equal(at(map, 0, -1, 1), 'x')
  await home()
  assert.equal(await read('.map-item strong'), 'Square playtest')
  await click('load')
  await clear()
  console.log('Square drag, undo, redo, holes, export, save, reload and clear passed')
  await click('edit')
  assert.deepEqual((await exported()).map, map)
  await flip('bottom')
  await click('back')
  await click('delete')
  await p.locator('#map-file').setInputFiles(file)
  await p.waitForSelector('.map-board', { state: 'attached', timeout: 30000 })
  assert.deepEqual((await exported()).map, map)
  await click('save')
  await click('back')
  await p.setViewportSize({ width: 390, height: 844 })
  await click('hex')
  await fill('#map-size', '10')
  await fill('#new-name', 'Hex circuit')
  await click('first-bottom')
  await tap('[type=submit]')
  await tick(1)
  assert.equal(await read('.counts'), 'Under · 0 food')
  await click('zoom')
  const [x, y] = await center('canvas.map-board')
  const touch = await p.context().newCDPSession(p)
  const delta = (await board.boundingBox()).height * 0.58
  for (const [type, dy] of [
    ['touchStart', delta / 2],
    ['touchMove', -delta / 2],
    ['touchEnd', 0],
  ]) {
    await touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + dy }],
    })
  }
  await tick(5)
  assert.equal(await read('.counts'), 'Top · 0 food')
  await click('reset')
  assert.equal(await p.locator(cmd('zoom')).getAttribute('aria-pressed'), 'false')
  await click('zoom')
  await tick(1)
  const zoomed = { ...initialView(), zoom: 2 }
  await p.touchscreen.tap(...(await project(hex, 0, 1, 1, zoomed)))
  await tick(1)
  assert.deepEqual((await exported()).map.sites, [[5, 6, 0]])
  await click('zoom')
  await tap(brush('O'))
  await place(hex, 0, -1)
  await flip('bottom')
  await tap(brush('*'))
  await place(hex, 0, 0, -1)
  await flip('top')
  await tap(brush('.'))
  await place(hex, 0, 1)
  await targetOne()
  const testMap = (await exported()).map
  assert.equal(at(testMap, 0, 0, 1), '.')
  assert.deepEqual(testMap.sites, [[5, 5, 1]])
  assert.equal(at(testMap, 0, 0, -1), 'O')
  await click('test')
  await tick(1)
  await p.touchscreen.tap(180, 410)
  await tick(5)
  await tap('[data-do=pause]')
  await tap('[data-do=retry]')
  await tick(1)
  await p.touchscreen.tap(180, 410)
  await tick(28)
  assert.match(await read('#face'), /Underside/)
  await tick(5)
  assert.equal(await read('.dialog h2'), 'Map clear')
  await tap('[data-do=creator]')
  assert.deepEqual((await exported()).map, testMap)
  await click('save')
  await home()
  assert.equal(await p.locator('.map-item').count(), 2)
  assert.equal(await p.evaluate(() => localStorage.getItem('snakes-solo-scores')), null)
  const stored = await p.evaluate(() =>
    Object.keys(localStorage)
      .filter((k) => k.startsWith('snake3d:map:'))
      .map((k) => localStorage.getItem(k)),
  )
  assert.deepEqual(stored.map((t) => parse(t).grid).sort(), ['hex', 'square'])
  assert.deepEqual(errors, [])
  console.log('Import, delete, touch, hex hole crossing, clear and draft restoration passed')
} catch (error) {
  await snapshot('creator-error')
  throw error
} finally {
  await browser.close()
}
