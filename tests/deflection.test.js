import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { Run } from '../src/game.js'
import { course, validate } from '../src/maps/format.js'
import { key, same } from '../src/maps/grid.js'
import { maps, presetFiles } from '../src/maps/campaign.js'
import { parse } from '../src/maps/library.js'

test('each campaign slot has one playable file in editor export format', () => {
  const folder = new URL('../src/maps/campaign/', import.meta.url)
  assert.deepEqual(readdirSync(folder).filter((f) => f.endsWith('.json')).sort(), presetFiles)
  for (const [i, map] of maps.entries()) {
    validate(map, true)
    const text = readFileSync(new URL(presetFiles[i], folder), 'utf8')
    assert.deepEqual(parse(text), map)
  }
})

function field(grid = 'square', topology = 'infinite') {
  const map = course(grid, 12, topology)
  map.sites.push([1, 1, 0])
  map.speed = 8
  const g = new Run(map)
  g.countdown = 0
  return g
}

function wall(g, ...cells) {
  for (const [q, r, s = 1] of cells) {
    const k = key({ q, r, s })
    g.hard.add(k)
    g.blocks.add(k)
  }
}

test('above minimum length even a low-energy snake survives a solid hit', () => {
  const g = field()
  g.length = 3
  g.evolution.energy = 5
  wall(g, [0, -1], [2, 0])
  g.queue.push(1)
  g.step()
  assert.equal(g.ended, false)
  assert.equal(g.length, 2)
  assert.equal(g.evolution.energy, 0)
  assert.equal(g.dir, 3)
  assert.deepEqual(g.queue, [])
  assert.ok(g.blocks.has('0,-1,1'))
  g.steer(-1)
  const fuel = g.evolution.fuel
  for (let i = 0; i < 24; i++) g.update(1 / 60, 1.74)
  assert.equal(g.body[0].q, 0)
  assert.equal(g.evolution.fuel, fuel)
  assert.ok(g.time < g.level.time)
  g.step()
  assert.equal(g.dir, 2)
  wall(g, [-1, 1])
  g.step()
  assert.equal(g.ended, 'lost')
  assert.equal(g.cause, 'wall')
})

test('equally clear exits favor the nearer end of the uninterrupted wall', () => {
  const g = field()
  wall(g, [0, -1], [1, -1], [2, -1], [-1, -1], [-3, -1])
  g.step()
  assert.equal(g.dir, 3)
  assert.equal(g.length, 2)
})

test('a looping wall with no end still allows a turn along the clear side', () => {
  const g = field()
  for (let q = -6; q < 6; q++) wall(g, [q, -1])
  g.blocks.add('1,0,1')
  g.step()
  assert.equal(g.dir, 3)
  assert.ok(!g.ended)
})

test('the turn avoids a folded body and the higher penalty is capped at minimum', () => {
  const g = field()
  g.length = 7
  g.body.push({ q: 1, r: 2, s: 1 }, { q: 1, r: 1, s: 1 }, { q: 1, r: 0, s: 1 })
  wall(g, [0, -1], [-2, 0])
  g.step()
  assert.equal(g.length, 4)
  assert.equal(g.dir, 1) // the removed tail no longer blocks the exit
  const h = field()
  h.length = 9
  h.body.push({ q: 1, r: 2, s: 1 }, { q: 1, r: 1, s: 1 }, { q: 1, r: 0, s: 1 })
  wall(h, [0, -1], [-2, 0])
  h.step()
  assert.equal(h.dir, 3)
  assert.ok(!h.body.some((p) => same(p, h.next)))
})

test('a dead end reverses the chain instead of driving the head through the neck', () => {
  const g = field()
  wall(g, [0, -1], [1, 0], [-1, 0], [-1, 1], [1, 1])
  const neck = g.body[1]
  g.step()
  assert.equal(g.body[0], neck)
  assert.equal(g.dir, 2)
  assert.ok(!g.body.some((part) => same(part, g.next)))
  g.step()
  assert.equal(g.ended, false)
  assert.equal(g.body[0].r, 2)
})

test('hex deflection considers sharp exits and honors the underside', () => {
  const g = field('hex', 'bordered')
  for (const tile of [...g.body, g.next]) tile.s = -1
  wall(g, [0, -1, -1], [1, -1, -1], [-1, 0, -1], [1, 0, -1])
  g.step()
  assert.equal(g.dir, 4)
  assert.equal(key(g.next), '-1,1,-1')
  assert.equal(g.ended, false)
})

test('path markers trigger once at nose contact without granting extra progress', () => {
  const map = course('square', 12)
  map.sites = [[6, 4, 0]]
  map.paths = [{ id: 'A', face: 0, requires: 0, cells: [[6, 5], [6, 4], [6, 3]] }]
  const hits = []
  const g = new Run(map, (kind, detail) => {
    if (kind === 'impact') hits.push(detail)
  })
  g.countdown = 0
  for (let i = 0; i < 3; i++) {
    g.contactAhead()
    g.contactAhead()
    g.step()
  }
  assert.deepEqual(hits.map((hit) => hit.kind), ['marker', 'gem', 'marker'])
  assert.ok(hits.every((hit) => hit.marker))
  assert.equal(g.evolution.greens, 1)
  assert.equal(g.progressUnits, 1 + 2 + map.rules.finish)
  assert.equal(g.multi, 2)
})
