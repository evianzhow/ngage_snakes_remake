import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { maps } from '../src/maps/campaign.js'
import { course, validate } from '../src/maps/format.js'
import { key } from '../src/maps/grid.js'
import { victoryLap } from '../src/finish.js'
import { pathWave } from '../src/paths.js'
import { solve } from '../scripts/routes.js'

test('campaign sites cannot be farmed, including ordered pickups', () => {
  for (const [i, map] of maps.entries()) {
    const g = new Run(i)
    const e = g.evolution
    assert.equal(map.rules.respawn, 0)
    g.body = []
    e.refreshSites()
    for (const k of e.sites) {
      assert.ok(g.gems.has(k))
      e.visit(k, {})
      e.tick(600, 1)
      assert.ok(!g.gems.has(k))
    }
    assert.equal(e.greens, map.sites.length)
    assert.equal(g.gems.size, 0)
  }
})

test('a covered ordered pickup waits for the trailing segment to leave', () => {
  const map = course('square', 10)
  map.sites = [[5, 4, 0], [5, 5, 0]]
  Object.assign(map.rules, { serial: 2, target: 2, respawn: 0 })
  const g = new Run(map)
  g.countdown = 0
  const site = key(g.body[0])
  g.step()
  assert.equal(g.evolution.greens, 1)
  assert.equal(g.gems.size, 0)
  assert.equal(g.evolution.bearing(), null)
  while (!g.oldTail || key(g.oldTail) !== site) {
    assert.ok(!g.gems.has(site))
    assert.ok(g.body.some((p) => key(p) === site))
    g.step()
  }
  assert.ok(!g.gems.has(site))
  g.step()
  assert.ok(g.gems.has(site))
  map.rules.target = 3
  assert.throws(() => validate(map, true), /exceeds/)
})

test('the floor arrow tracks the moving head across both seams, independent of camera direction', () => {
  for (const grid of ['square', 'hex']) {
    const map = course(grid, 12)
    map.sites = [[1, 1, 0]]
    const g = new Run(map)
    const e = g.evolution
    assert.equal(e.bearing(), null)
    g.countdown = 0
    const pitch = grid === 'hex' ? Math.sqrt(0.75) : 1
    // One column and one row ahead across the top-left seam, with the
    // half-row stagger of odd hex columns and a quarter-cell of travel.
    const pos = { x: 6 * pitch, z: 5.75 }
    const expected = Math.atan2(pitch, grid === 'hex' ? -1.75 : -1.25)
    assert.ok(Math.abs(e.bearing(pos) - expected) < 1e-8)
    g.dir = 2
    assert.ok(Math.abs(e.bearing(pos) - expected) < 1e-8)
    g.end('timeout')
    assert.equal(e.bearing(pos), null)
  }
})

test('the arrow follows the current face and hides while flipping or riding a path', () => {
  const map = course('square', 12, 'bordered')
  map.sites = [[7, 6, 0]]
  map.paths = [{ id: 'A', face: 1, requires: 0, cells: [[5, 6], [4, 6]] }]
  const g = new Run(map)
  g.countdown = 0
  assert.equal(g.evolution.bearing(), Math.PI / 2)
  g.next.s = -1
  assert.equal(g.evolution.bearing(), null)
  g.body[0].s = -1
  assert.equal(g.evolution.bearing(), -Math.PI / 2)
  g.evolution.path('-1,0,-1')
  assert.equal(g.evolution.bearing(), null)
})

test('custom respawn expiry cannot put a pickup inside the body', () => {
  const map = course('square', 10)
  map.sites = [[5, 4, 0]]
  const g = new Run(map)
  g.step()
  g.evolution.tick(20, 1)
  assert.equal(g.gems.size, 0)
  for (let i = 0; i < 6; i++) g.step()
  assert.equal(g.gems.size, 1)
})

test('insufficient length is fatal even with full energy, and costs just one life', () => {
  for (const solid of [true, false]) {
    const g = new Run(0)
    g.length = 2
    g.evolution.energy = 100
    g.blocks.add(key(g.next))
    if (solid) g.hard.add(key(g.next))
    g.step()
    assert.equal(g.cause, 'wall')
    assert.equal(g.ended, 'lost')
    assert.ok(g.evolution.energy > 0)
    g.update(10)
    g.step()
    assert.equal(g.lives, 2)
  }
})

test('victory laps can turn and loop without affecting saved run state', () => {
  for (const i of [0, 8]) {
    const { g } = solve(i)
    const snapshot = () => structuredClone([g.body, g.dir, g.time, g.lives, g.score, g.progressUnits, g.gems, g.blocks])
    const before = snapshot()
    const { pose, advance } = victoryLap(g, () => 0.4)
    const visited = new Set()
    for (let j = 0; j < 160; j++) {
      advance(0.1)
      const head = key(pose.body[0])
      assert.ok(!g.blocks.has(head))
      visited.add(head)
    }
    assert.ok(visited.size > 4)
    assert.deepEqual(snapshot(), before)
  }
})

test('new path cells light in order without restarting existing paths', () => {
  const g = new Run(3)
  const starts = pathWave(g)
  assert.equal(starts(0).size, 0)
  g.evolution.visit([...g.gems][0], {})
  const [first, second] = g.evolution.active[0].keys
  const times = starts(1)
  assert.equal(times.get(first), 1)
  assert.ok(times.get(second) > times.get(first))
  g.evolution.light()
  assert.equal(starts(5).get(first), 1)
})
