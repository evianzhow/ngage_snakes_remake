import * as T from 'three'
import { bodyMesh } from './models.js'
import { flatTile } from './tiles.js'
import { letterPickup } from './letters.js'

// A small board with a stepped silhouette. Every bend uses the tile axes.
export function titleScene(parts, diamond) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 120)
  camera.position.set(8.2, 10, 12)
  camera.lookAt(0, 0, 0)
  const board = new T.Group()
  scene.add(board)
  const tile = flatTile(false, 0, 0.45)
  const tileSets = [0x103842, 0x106758, 0x166986, 0x245396, 0x333d83, 0x522d78, 0x672956].map(
    (color) => new T.MeshBasicMaterial({ color }),
  )
  for (let r = -3; r <= 3; r++)
    for (let q = -3; q <= 3; q++) {
      if (Math.abs(q) + Math.abs(r) > 5 || (q === -3 && r < 0) || (q === 3 && r > 1)) continue
      const cell = new T.Mesh(tile, tileSets[Math.round((q + r + 6) / 2)])
      cell.position.set(q, 0, r)
      board.add(cell)
    }
  const line = [
    [0, 2],
    [1, 2],
    [1, 1],
    [1, 0],
    [0, 0],
    [-1, 0],
    [-2, 0],
    [-2, -1],
    [-2, -2],
    [-1, -2],
    [0, -2],
    [1, -2],
    [2, -2],
    [2.55, -2],
  ]
  const head = parts.head.clone()
  head.rotation.y = -Math.PI / 2
  head.scale.setScalar(1.24)
  head.position.set(0, 0.04, 2)
  const body = bodyMesh()
  body.update(
    line.map(([x, z], i) => ({
      p: new T.Vector3(x, 0.037, z),
      up: new T.Vector3(0, 1, 0),
      distance: i,
      joint: true,
    })),
  )
  board.add(head, body.obj)
  const items = []
  for (const [x, z] of [
    [-1.48, 2],
    [0, -1],
    [2, 0],
    [2, -1],
  ]) {
    const obj = diamond.clone()
    obj.scale.setScalar(0.58)
    obj.position.set(x, 0.6, z)
    board.add(obj)
    items.push(obj)
  }
  const token = letterPickup('N')
  token.object.position.set(-2.62, 0, 1.62)
  token.object.scale.setScalar(0.9)
  board.add(token.object)
  return (renderer, t, aspect) => {
    const portrait = aspect <= 0.8
    const w = portrait ? Math.max(9.7, aspect * 19) : Math.max(17.3, aspect * 10.4)
    const h = w / aspect
    const x = portrait ? 0 : w * 0.227
    const y = portrait ? 0.095 * h : 0
    camera.left = -w / 2 - x
    camera.right = w / 2 - x
    camera.top = h / 2 - y
    camera.bottom = -h / 2 - y
    camera.updateProjectionMatrix()
    for (let i = 0; i < items.length; i++) {
      items[i].position.y = 0.6 + Math.sin(t * 2 + i) * 0.068
      items[i].rotation.y = t * 0.75 + i
    }
    token.animate(t, 0.6)
    renderer.render(scene, camera)
  }
}
