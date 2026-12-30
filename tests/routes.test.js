import { solve } from '../scripts/routes.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { levels, maps } from '../src/maps/campaign.js'
import { key, moved, same, fromXY, point } from '../src/maps/grid.js'
import { course, blank, put, validate } from '../src/maps/format.js'
import { Draft } from '../src/editor/draft.js'

for (const [index, l] of levels.entries())
  test(l.name + ' clears at cruise speed without collisions', () => {
    const { g } = solve(index)
    assert.equal(g.ended, 'won')
    assert.ok(g.time > 0)
    assert.equal(g.lives, 3)
    assert.equal(g.progressUnits, g.total)
    if (index === 8) assert.ok(g.multi >= 14)
    if (index === 6) assert.equal(g.multi, 2)
  })
test('12 atlas layouts and 68 independent sites', () => {
  assert.equal(maps.length, 12)
  assert.equal(
    maps.reduce((n, m) => n + m.sites.length, 0),
    68,
  )
  assert.deepEqual(
    maps.map((m) => m.size),
    [24, 16, 16, 16, 24, 32, 32, 32, 32, 32, 32, 32],
  )
  for (const [i, m] of maps.entries()) {
    assert.equal(m.grid, i < 6 ? 'square' : 'hex')
    assert.equal(m.topology, 'infinite')
    assert.equal(new Run(i).holes.size, 0)
  }
})
test('countdown discards steering on both grids and on legacy respawn', () => {
  const old = blank('square', 9)
  put(old, 0, 1, 0, '*')
  for (const g of [new Run(0), new Run(6), new Run(old)]) {
    if (!g.evolution) {
      g.hard.add(key(g.next))
      g.step()
    }
    const next = g.next
    g.steer(-1)
    g.update(g.countdown - 0.01)
    g.steer(1)
    g.update(g.countdown)
    assert.equal(g.next, next)
    assert.deepEqual(g.queue, [])
    g.steer(1)
    assert.equal(g.dir, 1)
  }
})
test('countdown protects the timer and a timeout ends the round', () => {
  const g = new Run(0)
  g.update(1)
  assert.equal(g.time, g.level.time)
  g.countdown = 0
  g.update(g.time)
  assert.equal(g.ended, 'timeout')
})
test('boost and brake build up gradually and coast toward cruise on release', () => {
  for (const speed of [0.54, 1.74]) {
    const g = new Run(0)
    g.countdown = 0
    g.update(0.1, speed)
    const cruise = 0.1 * g.level.speed
    const sign = Math.sign(speed - 1)
    assert.ok(sign * (g.progress - cruise) > 0)
    assert.ok(sign * (speed * cruise - g.progress) > 0)
    const before = g.velocity
    g.update(0.1)
    assert.ok(sign * (before - g.velocity) > 0)
    assert.ok(sign * (g.velocity - 1) > 0)
  }
})

for (const index of [1, 6])
  test('every seam is one continuous step on ' + maps[index].grid, () => {
    const g = new Run(index),
      l = g.level
    const position = (p) => point(p, l.hex).map((v, i) => v + (i ? p.dz : p.dx || 0))
    for (let y = 0; y < l.width; y++)
      for (let x = 0; x < l.width; x++) {
        const p = fromXY(l, x, y)
        for (let d = 0; d < g.dirs; d++) {
          const tile = moved(p, d, l, g.holes)
          const [a, b] = point(p, l.hex),
            [c, e] = position(tile)
          assert.ok(Math.abs(Math.hypot(a - c, b - e) - 1) < 1e-9)
          assert.equal(tile.s, p.s)
          assert.equal(tile.dir, d)
          const back = moved(tile, (d + g.dirs / 2) % g.dirs, l, g.holes)
          assert.ok(same(back, p))
          assert.equal(back.dx, 0)
          assert.equal(back.dz, 0)
        }
      }
  })
test('only holes flip a looping map, bordered courses also flip at the rim', () => {
  for (const topology of ['infinite', 'bordered']) {
    const map = course('square', 8, topology)
    map.sites.push([0, 0, 0])
    const g = new Run(map)
    for (let i = 0; i < 5; i++) g.step()
    assert.equal(g.body[0].s, topology === 'infinite' ? 1 : -1)
    for (const f of [0, 1]) put(map, f, 0, -1, 'O')
    const hole = new Run(map)
    hole.update(hole.countdown)
    assert.ok(hole.dropping)
    hole.step()
    assert.equal(hole.body[0].s, -1)
    assert.equal(hole.dir, 2)
    hole.steer(1)
    assert.equal(hole.dir, 1)
  }
})
test('serial campaign sites open once, later groups and paths unlock by pickup count', () => {
  const g = new Run(2),
    e = g.evolution
  g.score = 4200
  for (let i = 0; i < 7; i++) {
    assert.equal(g.lanes.size, 0)
    assert.deepEqual([...g.gems], [e.sites[i]])
    e.visit(e.sites[i], {})
  }
  assert.ok(!g.gems.has(e.sites[0]))
  assert.equal(g.gems.size, 8)
  assert.equal(g.score, 4235)
  assert.deepEqual(
    e.active.map((p) => p.id),
    ['A'],
  )
  for (const k of e.active[0].keys.slice().reverse()) e.visit(k, {})
  assert.equal(g.multi, 2)
  assert.equal(e.active[0].id, 'B')
  e.visit('empty', {})
  assert.equal(g.multi, 2)
  e.visit(e.active[0].keys[0], {})
  e.visit('empty', {})
  assert.equal(g.multi, 1)
  assert.equal(e.active[0].id, 'B')
})
test('custom parallel sites return independently, movement consumes limited fuel', () => {
  const map = structuredClone(maps[3])
  map.rules.respawn = 10
  const g = new Run(map),
    e = g.evolution
  assert.equal(g.gems.size, 4)
  e.multiplier = 6
  e.visit(e.sites[1], {})
  assert.equal(g.score, 30)
  assert.equal(g.gems.size, 3)
  e.tick(5, 1.74)
  assert.equal(e.tick(1, 1.74), 1)
  e.visit(e.sites[0], {})
  e.tick(4, 1)
  assert.ok(g.gems.has(e.sites[1]))
  assert.ok(!g.gems.has(e.sites[0]))
  e.visit([...g.refills][0], {})
  assert.equal(e.fuel, 4)
})
test('breakable damage, solid deflection, zero energy and self collision', () => {
  const g = new Run(0)
  const k = key(g.next)
  g.blocks.add(k)
  g.step()
  assert.ok(!g.blocks.has(k))
  assert.equal(g.evolution.energy, 35)
  const wall = key(g.next)
  g.length = 10
  g.evolution.energy = 100
  g.blocks.add(wall)
  g.hard.add(wall)
  g.step()
  assert.ok(g.blocks.has(wall))
  assert.notEqual(g.dir, 0)
  assert.equal(g.evolution.energy, 55)
  g.evolution.damage(true)
  g.evolution.damage(true)
  assert.equal(g.evolution.energy, 0)
  assert.equal(g.length, 2)
  assert.equal(g.ended, false)
  g.evolution.damage(true)
  assert.equal(g.ended, 'lost')
  assert.equal(g.lives, 2)
  const h = new Run(1)
  h.next = h.body[1]
  h.step()
  assert.equal(h.ended, 'lost')
  assert.equal(h.cause, 'tail')
})
test('editor undo restores layered cells and rejects invalid routes, loops and gates', () => {
  const draft = new Draft(course('hex', 10))
  draft.map.paths.push({ id: 'A', face: 0, requires: 0, cells: [] })
  draft.begin()
  draft.paint(0, 0, -1, 'path')
  draft.paint(0, 0, -2, 'path')
  draft.paint(0, 0, -2, '*')
  draft.commit()
  validate(draft.map, true)
  draft.history('undo')
  assert.equal(draft.map.paths[0].cells.length, 0)
  assert.equal(draft.map.sites.length, 0)
  draft.history('redo')
  assert.throws(() => course('hex', 9))
  const path = draft.map.paths[0]
  path.requires = 'A'
  assert.throws(() => validate(draft.map))
  path.requires = 0
  path.cells.push([0, 0])
  assert.throws(() => validate(draft.map))
})
test('bonus is a separate square round that awards a life', () => {
  const { g } = solve(12)
  assert.ok(g.bonusRound)
  assert.equal(g.lives, 4)
  assert.equal(g.ended, 'won')
})

test('both chapters allow the five-letter life and all six bonus letters on stage six', () => {
  let collected = 0
  for (let i = 0; i < 11; i++) {
    const { g } = solve(i, true, collected)
    assert.equal(g.ended, 'won', g.level.name)
    assert.ok(g.gotPiece, g.level.name)
    assert.equal(g.lives, i === 4 || i === 10 ? 4 : 3)
    if (i === 5) assert.equal(g.bonusLetters, 6)
    collected = g.collected
  }
})

test('a floor correction leaves the site intact and undo restores the sampled color', () => {
  const d = new Draft(maps[0])
  const sites = structuredClone(d.map.sites)
  d.tint = '#12af45'
  d.begin()
  d.paint(0, -12, -12, 'tint')
  d.commit()
  assert.equal(d.map.colors.slice(0, 3), '1a4')
  assert.deepEqual(d.map.sites, sites)
  d.history('undo')
  assert.deepEqual(d.map, maps[0])
})
