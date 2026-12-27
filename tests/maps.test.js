import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { Run, fullSet } from '../src/game.js'
import { bodyMesh } from '../src/models.js'
import { maps } from '../src/maps/campaign.js'
import { inside, key } from '../src/maps/grid.js'
import { at, blank, cells, decode, geometry, put, validate } from '../src/maps/format.js'
import { library, parse, serialize } from '../src/maps/library.js'
import { Draft, find } from '../src/editor/draft.js'

test('all campaign maps round trip through the custom map format', () => {
  for (const [i, map] of maps.entries()) {
    const original = new Run(i)
    const copy = new Run(parse(serialize(map)))
    for (const field of [
      'gems',
      'blocks',
      'pads',
      'hard',
      'holes',
      'letter',
      'start',
      'total',
      'time',
    ])
      assert.deepEqual(copy[field], original[field], map.name + ' ' + field)
    assert.equal(copy.level.speed, original.level.speed)
    assert.equal(copy.level.dual, original.level.dual)
  }
})

test('size limits, even squares and hex rows map one-to-one to playable cells', () => {
  for (const [grid, size] of [
    ['hex', 3],
    ['hex', 15],
    ['square', 7],
    ['square', 30],
    ['square', 31],
  ]) {
    const map = blank(grid, size)
    validate(map)
    const points = Array.from(cells(map))
    const count = grid === 'square' ? size * size : 1 + 3 * size * (size + 1)
    assert.equal(points.length, count)
    for (const p of points) {
      assert.ok(inside(p, geometry(map)))
      assert.equal(at(map, 1, p.q, p.r), '.')
      put(map, 1, p.q, p.r, '*')
    }
    assert.equal(decode(map).gems.size, count)
  }
  for (const args of [
    ['square', 6],
    ['hex', 16],
    ['hex', 3.5],
    ['hex', NaN],
    ['circle', 9],
  ])
    assert.throws(() => blank(...args))
})

test('drafts can be saved empty but require food for play', () => {
  const map = blank('square', 9)
  assert.deepEqual(parse(serialize(map)), map)
  assert.throws(() => new Run(map), /food/)
  put(map, 0, 0, 1, '*')
  const g = new Run(map)
  g.step()
  assert.equal(g.ended, 'won')
  assert.equal(new Run(map).gems.size, 1)
})

test('malformed documents fail validation before play', () => {
  for (const damage of [
    (m) => m.version++,
    (m) => (m.time = -1),
    (m) => (m.speed = null),
    (m) => m.faces.push([]),
    (m) => m.faces[0].pop(),
    (m) => (m.faces[0][0] += '.'),
    (m) => put(m, 1, 1, 0, '?'),
    (m) => put(m, 0, 0, 0, 'O'),
    (m) => put(m, 1, 0, 0, 'S'),
    (m) => put(m, 0, 0, 4, '#'),
    (m) => {
      put(m, 0, 0, 0, 'L')
      put(m, 1, 0, 0, 'L')
    },
  ]) {
    const map = blank('hex', 5)
    damage(map)
    assert.throws(() => parse(JSON.stringify(map)))
  }
})

test('painting reserves the spawn and protects occupied tiles across a hole', () => {
  const d = new Draft(blank('hex', 4))
  assert.ok(d.paint(0, 0, 2, '*'))
  assert.ok(d.paint(1, 0, 3, 'O'))
  assert.ok(d.paint(0, 0, 4, 'S'))
  d.paint(0, 1, 0, 'S')
  assert.deepEqual(find(d.map, 'S'), { f: 0, q: 1, r: 0 })
  d.paint(1, 0, 0, '*')
  assert.ok(d.paint(0, 0, 0, 'O'))
  d.paint(1, 0, 0, '.')
  d.paint(0, 0, 0, 'O')
  assert.ok(d.paint(1, 0, 0, '*'))
  assert.equal(at(d.map, 1, 0, 0), 'O')
  d.paint(1, 0, 0, '.')
  assert.equal(at(d.map, 0, 0, 0), '.')
  validate(d.map)
})

test('undo and redo handle a stroke on both faces and discard a changed future', () => {
  const d = new Draft(blank('square', 11))
  d.begin()
  d.paint(0, 1, 1, 'O')
  d.paint(0, 2, 1, 'O')
  d.commit()
  assert.equal(d.undo.length, 1)
  d.history('undo')
  assert.equal(find(d.map, 'O'), undefined)
  d.history('redo')
  assert.equal(at(d.map, 1, 2, 1), 'O')
  d.history('undo')
  d.begin()
  d.paint(1, 0, 0, 'L')
  d.paint(0, 1, 0, 'L')
  d.commit()
  assert.equal(d.redo.length, 0)
  assert.equal(at(d.map, 1, 0, 0), '.')
  validate(d.map)
})

test('a custom boost stacks with food and a letter awards local charge only', () => {
  const d = new Draft(blank('hex', 6))
  d.paint(0, 0, 3, '>')
  d.paint(0, 0, 3, '*')
  d.paint(0, 0, 2, 'L')
  d.paint(0, 0, 1, '*')
  const run = new Run(d.map, () => {}, fullSet)
  assert.equal(run.collected, 0)
  run.step()
  assert.ok(run.boost > 0)
  assert.equal(run.score, 100)
  run.step()
  assert.ok(run.gotPiece)
  assert.equal(run.ended, 'won')
  assert.equal(run.gems.size, 1)
  assert.ok(run.gems.has(key({ q: 0, r: 1, s: 1 })))
})

test('map storage updates by id, preserves unrelated records and skips broken entries', () => {
  const store = new Map([
    ['coilshift-scores', '{}'],
    ['snake3d:map:broken', 'wrong'],
  ])
  const db = library({
    get length() {
      return store.size
    },
    key: (i) => [...store.keys()][i],
    getItem: (k) => store.get(k),
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  })
  const map = blank('square', 11)
  const id = db.save(map)
  map.name = 'Updated'
  db.save(map, id)
  const result = db.list()
  assert.equal(result.invalid, 1)
  assert.deepEqual(result.items, [{ id, map }])
  db.remove(id)
  assert.equal(store.size, 2)
  assert.throws(
    () =>
      library({
        setItem() {
          throw Error()
        },
      }).save(map),
    /Export/,
  )
})

test('a long custom snake can grow beyond the initial vertex buffer', () => {
  const mesh = bodyMesh()
  mesh.update(
    Array.from({ length: 200 }, (_, i) => ({
      p: new Vector3(0, 0, i),
      up: new Vector3(0, 1, 0),
      distance: i,
      joint: true,
    })),
  )
  const { geometry } = mesh.obj
  assert.ok(geometry.drawRange.count > 6000)
  assert.ok(geometry.drawRange.count <= geometry.attributes.position.count)
  assert.ok(geometry.attributes.position.array.every(Number.isFinite))
})
