import * as T from 'three'
import { inside, point } from '../maps/grid.js'

const { clamp, degToRad } = T.MathUtils
const tau = 2 * Math.PI
export const sideOf = (view) => (Math.sin(view.pitch) < 0 ? -1 : 1)
export const initialView = (side = 1) => ({
  yaw: 0.43,
  pitch: side * 0.91,
  zoom: 1,
  x: 0,
  y: 0,
})

export function rotate(view, dx, dy, dual) {
  view.yaw -= dx * tau
  view.pitch -= dy * Math.PI
  if (!dual) view.pitch = clamp(view.pitch, 0.37, Math.PI - 0.37)
}

export function zoomAt(view, factor, x = 0, y = 0) {
  const next = clamp(view.zoom * factor, 1, 5)
  const scale = next / view.zoom
  view.x = next === 1 ? 0 : x + (view.x - x) * scale
  view.y = next === 1 ? 0 : y + (view.y - y) * scale
  view.zoom = next
}

// Use an explicit up vector so the camera can pass over either pole without
// an abrupt half-turn. Frame the outer corners of the shared plane.
export function frameCamera(camera, view, level, width, height) {
  const { yaw, pitch, zoom } = view
  const { size } = level
  const hex = level.hex && !level.width
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    h = Math.cos(pitch),
    v = Math.sin(pitch)
  const out = new T.Vector3(s * h, v, c * h)
  camera.up.set(-s * v, h, -c * v)
  const right = new T.Vector3(c, 0, -s)
  const radius = size + (hex ? 1 / Math.sqrt(3) : 0.5)
  const ratio = width / height
  const tan = Math.tan(degToRad(camera.fov / 2))
  let distance = (0.76 * radius) / tan
  for (let i = 0; i < (hex ? 6 : 4); i++) {
    const angle = hex ? (i * Math.PI) / 3 : (i * Math.PI) / 2 + Math.PI / 4
    const scale = hex ? radius : radius * Math.SQRT2
    const corner = new T.Vector3(Math.sin(angle) * scale, 0, Math.cos(angle) * scale)
    const extent = Math.max(Math.abs(corner.dot(right)) / ratio, Math.abs(corner.dot(camera.up)))
    distance = Math.max(distance, corner.dot(out) + extent / (tan * 0.91))
  }
  camera.position.copy(out).multiplyScalar(distance)
  camera.lookAt(0, 0, 0)
  camera.zoom = zoom
  view.x = clamp(view.x, -0.48 * zoom, 0.48 * zoom)
  view.y = clamp(view.y, -0.48 * zoom, 0.48 * zoom)
  camera.setViewOffset(width, height, -view.x * width, -view.y * height, width, height)
  camera.updateMatrixWorld()
}

// Inverse of point(). Hex cells are the nearest centers on a triangular
// lattice. Test the two closest columns and the closest row in each.
export function tileAt(level, x, z) {
  const { size: n, hex } = level
  const col = hex ? x / Math.sqrt(0.75) : x
  let tile,
    best = Infinity
  for (let q = Math.floor(col + n) - n; q <= Math.ceil(col + n) - n; q++) {
    const r = Math.round(z - (hex ? q / 2 : 0) + n) - n
    const [cx, cz] = point({ q, r }, hex)
    const distance = (cx - x) ** 2 + (cz - z) ** 2
    if (distance < best) {
      tile = { q, r }
      best = distance
    }
  }
  return tile && inside(tile, level) ? tile : null
}

export function pickTile(camera, level, side, x, y, objects = []) {
  const caster = new T.Raycaster()
  caster.setFromCamera({ x, y }, camera)
  if (Math.abs(caster.ray.direction.y) < 0.001) return null
  const plane = new T.Plane(new T.Vector3(0, side, 0), 0)
  const point = caster.ray.intersectPlane(plane, new T.Vector3())
  // A tall wall's cap or a floating pickup can project over a nearby tile.
  // Its visible mesh wins. Empty apertures still have a pickable base plane.
  const hit = caster.intersectObjects(objects, true)[0]
  if (hit) {
    let obj = hit.object
    while (obj && !obj.userData.tile) obj = obj.parent
    if (obj) return obj.userData.tile
  }
  return point && tileAt(level, point.x, point.z)
}
