import { routes } from '../scripts/routes.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { levels } from '../src/maps/campaign.js'
import { wrap, key, holeKey, moved, same } from '../src/maps/grid.js'
for (const [index, l] of levels.entries())
  test(l.name + ' can be cleared with a perfect streak', () => {
    const g = new Run(index)
    assert.equal(g.total, routes[index].reduce((n, [, steps]) => n + steps, -2) - g.holes.size)
    for (const hole of g.holes) {
      for (const side of [1, -1]) assert.ok(!g.gems.has(hole + ',' + side))
    }
    g.countdown = 0
    for (const [dir, n] of routes[index]) {
      let delta = wrap(dir - g.dir, g.dirs)
      if (delta > g.dirs / 2) delta -= g.dirs
      assert.ok(Math.abs(delta) < g.dirs / 2)
      if (delta) g.steer(delta * g.body[0].s)
      for (let i = 0; i < n; i++) {
        assert.equal(g.dir, dir)
        assert.ok(g.next)
        let p = key(g.body[0])
        while (!g.ended && key(g.body[0]) === p) g.update(0.01)
      }
    }
    assert.equal(g.ended, 'won')
    assert.equal(g.shields, 3)
    assert.equal(g.streak, g.total)
  })
test('blocks cost a shield, disappear, and do not stop movement', () => {
  const g = new Run(1)
  g.blocks.add(key(g.next))
  g.step()
  assert.equal(g.shields, 2)
  assert.ok(!g.blocks.has(key(g.body[0])))
})
test('a tail collision costs one shield and returns the head to spawn', () => {
  const g = new Run(0)
  g.update(g.countdown)
  g.length = 7
  for (let i = 0; i < 5; i++) g.step()
  for (let i = 0; i < 3; i++) {
    g.steer(1)
    g.step()
  }
  assert.equal(g.shields, 2)
  assert.equal(key(g.body[0]), key(g.start))
})
test('solid edges reset twice, third contact ends the round', () => {
  const g = new Run(0)
  for (let i = 0; i < 3; i++) for (let j = 0; j < 17; j++) g.step()
  assert.equal(g.ended, 'lost')
  assert.equal(g.shields, 0)
})
test('launch and respawn countdowns discard turns until the clock reaches zero', () => {
  for (const index of [0, 2]) {
    const g = new Run(index)
    for (const phase of ['launch', 'respawn']) {
      if (phase === 'respawn') {
        g.hard.add(key(g.next))
        g.step()
        assert.equal(g.shields, 2)
      }
      assert.ok(g.countdown > 0)
      const next = g.next
      g.steer(-1)
      g.update(g.countdown - 0.01)
      g.steer(g.level.hex ? 2 : 1)
      g.update(g.countdown)
      assert.equal(g.dir, 0)
      assert.equal(g.next, next)
      assert.deepEqual(g.queue, [])
      g.steer(1)
      assert.equal(g.dir, 1)
    }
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

import { word, fullSet } from '../src/game.js'

// Search the actual movement graph, using no shortcuts through blocks or
// reversals. Then replay those turns in the game so tail hits count.
function routeToLetter(g) {
  const todo = [{ p: g.start, turns: [] }],
    seen = new Set()
  for (let i = 0; i < todo.length; i++) {
    const { p, turns } = todo[i]
    if (same(p, g.letter)) return turns
    for (const turn of [0, 1, -1, ...(g.dirs === 6 ? [2, -2] : [])]) {
      const dir = wrap(p.dir + p.s * turn, g.dirs)
      const next = moved(p, dir, g.level, g.holes)
      if (!next || g.blocks.has(key(next))) continue
      const state = key(next) + ',' + next.dir
      if (seen.has(state)) continue
      seen.add(state)
      todo.push({ p: next, turns: turns.concat(turn) })
    }
  }
}
test('each optional letter can be collected on a safe route', () => {
  let mask = 0
  for (const [i, level] of levels.entries()) {
    const game = new Run(i, () => {}, mask)
    game.update(game.countdown)
    const path = routeToLetter(game)
    assert.ok(path, level.name)
    for (const turn of path) {
      if (turn) game.steer(turn)
      game.step()
    }
    assert.equal(game.shields, 3, level.name)
    assert.ok(game.gotPiece, level.name)
    assert.ok(game.score >= 500)
    assert.equal(game.progressUnits, game.total - game.gems.size + 5)
    mask = game.collected
    if (i < 5) assert.equal(game.piece, word[i])
    if (i === 3) assert.equal(mask, 15)
    if (i >= 4) assert.equal(game.multi, 2)
  }
  assert.equal(mask, fullSet)
})
test('a forward flip reverses the board heading and keeps steering relative to the head', () => {
  const g = new Run(1)
  g.update(g.countdown)
  for (let i = 0; i < 8; i++) g.step()
  g.steer(-1)
  g.step()
  g.step()
  assert.equal(g.dropping, true)
  const before = [g.score, g.progressUnits, g.streak]
  g.step()
  assert.deepEqual([g.score, g.progressUnits, g.streak], before)
  assert.equal(g.body[0].s, -1)
  assert.equal(g.dir, 1)
  g.steer(1)
  assert.equal(g.dir, 0)
})
test('a hard wall costs one shield and survives the impact', () => {
  const g = new Run(1),
    k = key(g.next)
  g.blocks.add(k)
  g.hard.add(k)
  g.step()
  assert.equal(g.shields, 2)
  assert.ok(g.blocks.has(k))
  assert.deepEqual(g.body[0], g.start)
})
