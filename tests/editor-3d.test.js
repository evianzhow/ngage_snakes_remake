import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { initialView, rotate, frameCamera, pickTile, sideOf, zoomAt } from '../src/editor/camera.js'
import { point } from '../src/maps/grid.js'
import { blank, cells, geometry, put, readTiles } from '../src/maps/format.js'
import { createPlayfield } from '../src/playfield.js'
import { gem, snakeModels } from '../src/models.js'

test('top and underside project back to the same square and axial tiles after orbiting', () => {
  for (const map of [blank('hex', 15), blank('square', 10), blank('square', 31)]) {
    const level = geometry(map)
    const camera = new T.PerspectiveCamera(27, 1, 0.1, 1000)
    for (const pitch of [-1.85, -0.45, 0.65, Math.PI / 2]) {
      const view = { ...initialView(), yaw: 2.6, pitch }
      const side = sideOf(view)
      frameCamera(camera, view, level, 387, 665)
      for (const { q, r } of cells(map)) {
        const [x, z] = point({ q, r }, level.hex)
        const ndc = new T.Vector3(x, 0, z).project(camera)
        assert.ok(Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1)
        assert.deepEqual(pickTile(camera, level, side, ndc.x, ndc.y), { q, r })
      }
    }
  }
})

test('vertical orbit flips dual maps, single-face maps stay upright, zoom tracks the pointer', () => {
  const view = initialView()
  rotate(view, 0.3, 0.7, true)
  assert.equal(sideOf(view), -1)
  rotate(view, 0, -0.7, true)
  assert.equal(sideOf(view), 1)
  rotate(view, 0, 0.7, false)
  assert.equal(sideOf(view), 1)
  const camera = new T.PerspectiveCamera(27, 1, 0.1, 1000)
  const level = geometry(blank('square', 9))
  frameCamera(camera, view, level, 780, 400)
  const before = new T.Vector3(1, 0, 2).project(camera)
  zoomAt(view, 2, before.x / 2, -before.y / 2)
  frameCamera(camera, view, level, 780, 400)
  const after = new T.Vector3(1, 0, 2).project(camera)
  assert.ok(before.distanceTo(after) < 1e-6)
})

test('3D edits synchronize props, paired holes and the snake without replacing the shared scene', () => {
  const map = blank('hex', 5)
  const read = () => ({ ...readTiles(map), index: -1, piece: 'N' })
  const field = createPlayfield(read(), snakeModels(), gem())
  put(map, 0, 1, 0, '#')
  put(map, 1, 1, 0, '+')
  put(map, 1, 0, 0, 'L')
  for (const f of [0, 1]) put(map, f, 2, 0, 'O')
  field.sync(read())
  const camera = new T.PerspectiveCamera(27, 1, 0.1, 1000)
  frameCamera(camera, initialView(), geometry(map), 900, 500)
  field.overview(1, camera.position, 0, true)
  const block = field.obstacles.get('1,0,1')
  assert.ok(block.visible && field.nose.visible)
  assert.equal(field.rims.length, 1)
  assert.ok(!field.gems.get('1,0,-1').visible)
  field.scene.updateMatrixWorld(true)
  const projected = block.position
    .clone()
    .add(new T.Vector3(0, 0.42, 0))
    .project(camera)
  assert.deepEqual(pickTile(camera, geometry(map), 1, projected.x, projected.y, [block]), {
    q: 1,
    r: 0,
    s: 1,
  })
  field.overview(-1, new T.Vector3(2, -4, 2), 0, true)
  assert.ok(!block.visible && !field.nose.visible)
  assert.ok(
    field.token.object.visible &&
      field.gems.get('1,0,-1').visible &&
      field.pads.get('1,0,-1').visible,
  )
  put(map, 1, 0, 0, '.')
  for (const f of [0, 1]) put(map, f, 2, 0, '.')
  field.sync(read())
  assert.equal(field.obstacles.get('1,0,1'), block)
  assert.equal(field.rims.length, 0)
  assert.ok(!field.token.object.visible)
  field.dispose()
})

test('both faces share one flat border per hole with no side walls', () => {
  for (const map of [blank('square', 10), blank('hex', 5)]) {
    const q = map.grid === 'square' ? 0.5 : 0
    for (const f of [0, 1]) put(map, f, q, q, 'O')
    const field = createPlayfield(
      { ...readTiles(map), index: -1, piece: 'N' },
      snakeModels(),
      gem(),
    )
    const batches = field.scene.children.filter((obj) => obj.isInstancedMesh)
    const top = batches.find((batch) => batch.material.side === T.FrontSide)
    const underside = batches.find((batch) => batch.material.side === T.BackSide)
    assert.equal(top.geometry, underside.geometry)
    assert.deepEqual(top.instanceMatrix.array, underside.instanceMatrix.array)
    assert.notDeepEqual(top.instanceColor.array, underside.instanceColor.array)
    assert.equal(field.rims.length, 1)
    const [rim] = field.rims
    assert.equal(rim.material.side, T.DoubleSide)
    assert.equal(rim.geometry.parameters.phiSegments, 1)
    assert.equal(rim.children.length, 0)
    assert.deepEqual(rim.position, field.location({ q, r: q }))
    // Both views must hit the same band exactly once, at board height.
    rim.updateMatrixWorld()
    for (const side of [1, -1]) {
      const origin = rim.position.clone().add(new T.Vector3(0.06, side, 0.46))
      const ray = new T.Raycaster(origin, new T.Vector3(0, -side, 0))
      const hits = ray.intersectObjects(field.rims)
      assert.equal(hits.length, 1)
      assert.ok(Math.abs(hits[0].point.y) < 1e-10)
    }
    for (const obj of [...batches, ...field.rims]) {
      obj.updateMatrixWorld()
      const positions = obj.geometry.attributes.position
      const transform = new T.Matrix4()
      const point = new T.Vector3()
      for (let i = 0; i < (obj.isInstancedMesh ? obj.count : 1); i++) {
        if (obj.isInstancedMesh) obj.getMatrixAt(i, transform)
        for (let j = 0; j < positions.count; j++) {
          point
            .fromBufferAttribute(positions, j)
            .applyMatrix4(transform)
            .applyMatrix4(obj.matrixWorld)
          assert.equal(point.y, 0)
        }
      }
    }
    for (const tile of cells(map)) {
      const a = field.location({ ...tile, s: 1 })
      const b = field.location({ ...tile, s: -1 })
      assert.equal(a.y, 0)
      assert.deepEqual(a, b)
    }
    field.dispose()
  }
})
