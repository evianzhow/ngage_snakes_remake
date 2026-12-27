import { flatTile, tileModels } from './tiles.js'
import * as T from 'three'
import { point, inside, key, holeKey } from './maps/grid.js'
import { bodyMesh } from './models.js'
import { letterPickup } from './letters.js'

const V = (...args) => new T.Vector3(...args)
export function align(object, direction, normal) {
  const x = normal.clone().cross(direction).normalize()
  const y = direction.clone().cross(x).normalize()
  object.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, direction))
}

// One scene for gameplay, the opening flyover and the editor. Keep geometry
// and materials across edits, including the instanced floor on both sides.
export function createPlayfield(game, parts, diamond) {
  const scene = new T.Scene()
  const { level } = game,
    n = level.size,
    hex = level.hex
  const location = (p, h = 0) => {
    const [x, z] = point(p, hex)
    return V(x, h ? p.s * h : 0, z)
  }

  const cells = []
  for (let q = -n; q <= n; q++)
    for (let r = -n; r <= n; r++) if (inside({ q, r }, level)) cells.push({ q, r })
  const models = tileModels(hex)
  const { rim, soft, solid, pad } = models
  const tileLayers = []
  function layer(geometry, side, color, outline = false) {
    const batch = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({ side }), cells.length)
    scene.add(batch)
    batch.frustumCulled = false
    tileLayers.push({ batch, colors: [], outline, color })
  }
  const transform = new T.Matrix4()
  function terrain() {
    for (const { batch, colors, color } of tileLayers) {
      let index = 0
      cells.forEach(({ q, r }) => {
        if (game.holes.has(holeKey({ q, r }))) return
        const [x, z] = point({ q, r }, hex)
        transform.makeTranslation(x, 0, z)
        batch.setMatrixAt(index, transform)
        const rgb = new T.Color(color(q, r))
        colors[index] = { rgb, r }
        batch.setColorAt(index++, rgb)
      })
      batch.count = index
      colors.length = index
      batch.instanceMatrix.needsUpdate = true
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    }
    lastReveal = 1
  }
  const white = new T.Color(0xced4e2),
    black = new T.Color(0x050813),
    scratch = new T.Color()
  let lastReveal = -1
  function reveal(value) {
    if (lastReveal === value) return
    lastReveal = value
    for (const { batch, colors, outline } of tileLayers) {
      colors.forEach(({ rgb, r }, i) => {
        const u =
          value === 1 ? 1 : T.MathUtils.clamp(value * 1.38 - ((n - r) / (2 * n)) * 0.38, 0, 1)
        batch.setColorAt(i, scratch.copy(outline ? white : black).lerp(rgb, u))
      })
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    }
  }
  // Bands meet at their edges, with no overlapping fills or depth offsets.
  // Opposite winding selects exactly one color per tile from either viewpoint.
  layer(flatTile(hex, 0.472, 0.5), T.DoubleSide, () => 0x040715)
  layer(
    flatTile(hex, 0.455, 0.472),
    T.DoubleSide,
    (q, r) => {
      const edge = Math.max(Math.abs(q), Math.abs(r), hex ? Math.abs(q + r) : 0) === n
      return edge ? (level.dual ? 0xc485ff : 0xe54564) : 0x09132a
    },
    true,
  )
  const face = flatTile(hex, 0, 0.455)
  for (const s of level.dual ? [1, -1] : [1]) {
    layer(face, s === 1 ? T.FrontSide : T.BackSide, (q, r) => {
      if (game.pads.has(key({ q, r, s }))) return 0x00baff
      // Each region keeps its color in board coordinates as the player turns.
      const hue =
        (s === 1 ? 0.59 : 0.75) +
        0.082 * Math.sin(q * 0.27 + game.index) +
        0.058 * Math.sin(r * 0.28)
      const lightness = 0.257 + 0.066 * Math.cos((q - r) * 0.26) + 0.025 * ((q + r) & 1)
      return new T.Color().setHSL(hue, 0.65, lightness, T.SRGBColorSpace)
    })
  }

  const rims = []
  function updateRims() {
    let i = 0
    for (const k of game.holes) {
      const [q, r] = k.split(',').map(Number)
      if (!rims[i]) {
        rims[i] = rim.clone()
        scene.add(rims[i])
      }
      rims[i++].position.copy(location({ q, r }))
    }
    while (rims.length > i) scene.remove(rims.pop())
  }
  const pads = new Map(),
    obstacles = new Map(),
    gems = new Map()
  let token = null
  const nose = parts.head.clone(),
    chain = bodyMesh()
  nose.material = parts.head.material.clone()
  scene.add(nose, chain.obj)

  function syncMeshes(collection, keys, template, height) {
    for (const [k, obj] of collection) {
      if (keys.has(k) && obj.geometry === template(k).geometry) continue
      scene.remove(obj)
      collection.delete(k)
    }
    for (const k of keys) {
      if (collection.has(k)) continue
      const [q, r, s] = k.split(',').map(Number)
      const obj = template(k).clone()
      obj.position.copy(location({ q, r, s }, height(k)))
      if (s < 0 && collection !== gems) obj.rotation.z = Math.PI
      obj.userData.tile = { q, r, s }
      scene.add(obj)
      collection.set(k, obj)
    }
  }
  const unchanged = (a, b) => a && a.size === b.size && [...b].every((k) => a.has(k))
  function sync(next) {
    const holesChanged = !next || !unchanged(game.holes, next.holes)
    const padsChanged = !next || !unchanged(game.pads, next.pads)
    if (next) game = next
    if (holesChanged || padsChanged) terrain()
    if (holesChanged) updateRims()
    syncMeshes(
      obstacles,
      game.blocks,
      (k) => (game.hard.has(k) ? solid : soft),
      (k) => (game.hard.has(k) ? 0.42 : 0.25),
    )
    syncMeshes(
      pads,
      game.pads,
      () => pad,
      () => 0.04,
    )
    syncMeshes(
      gems,
      game.gems,
      () => diamond,
      () => 0.46,
    )
    if (game.letter) {
      if (!token) {
        token = letterPickup(game.piece)
        scene.add(token.object)
      }
      token.object.rotation.z = game.letter.s === 1 ? 0 : Math.PI
      token.object.position.copy(location(game.letter))
      token.object.userData.tile = game.letter
    } else if (token) token.object.visible = false
  }
  sync()
  function animateLetter(time, eye) {
    const center = token.object.position
    const heading = Math.atan2((eye.x - center.x) * game.letter.s, eye.z - center.z)
    token.animate(time, heading)
  }

  function overview(side, eye, time, editing = false) {
    reveal(1)
    for (const m of pads.values()) m.visible = m.userData.tile.s === side
    for (const b of obstacles.values()) b.visible = b.userData.tile.s === side
    for (const m of gems.values()) {
      m.visible = m.userData.tile.s === side
      m.scale.setScalar(editing ? 0.59 : 0.72)
      m.rotation.y = time * 1.8
    }
    if (token && game.letter) {
      token.object.visible = game.letter.s === side
      animateLetter(time, eye)
      token.object.scale.setScalar(editing ? 1.05 : 1.55)
    }
    nose.visible = side === 1
    nose.position.copy(location(game.start, 0.02))
    align(nose, V(0, 0, -1), V(0, 1, 0))
    nose.scale.setScalar(editing ? 1.12 : 1.65)
    chain.obj.visible = editing && side === 1
    if (chain.obj.visible) {
      chain.update(
        [0, 1, 2.4].map((distance) => ({
          p: nose.position.clone().add(V(0, 0, distance)),
          up: V(0, 1, 0),
          distance,
          joint: true,
        })),
      )
    }
  }

  function dispose() {
    const geometries = new Set(),
      materials = new Set()
    function collect(o) {
      if (o.isInstancedMesh) o.dispose()
      if (o.geometry) geometries.add(o.geometry)
      if (o.material) materials.add(o.material)
    }
    for (const object of [scene, soft, solid, pad, rim]) object.traverse(collect)
    for (const shared of [parts.head, diamond])
      shared.traverse((o) => {
        geometries.delete(o.geometry)
        materials.delete(o.material)
      })
    for (const g of geometries) g.dispose()
    for (const m of materials) m.dispose()
  }

  return {
    models,
    pads,
    scene,
    location,
    reveal,
    rims,
    obstacles,
    gems,
    nose,
    chain,
    sync,
    overview,
    get token() {
      return token
    },
    animateLetter,
    dispose,
  }
}
