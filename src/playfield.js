import { flatTile, tileModels } from './tiles.js'
import * as T from 'three'
import { point, inside, fromXY, toXY, key, holeKey } from './maps/grid.js'
import { bodyMesh } from './models.js'
import { reflectiveFloor, pathWave } from './paths.js'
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
  const world = new T.Group()
  scene.add(world)
  const { level } = game,
    n = level.size,
    hex = level.hex
  const location = (p, h = 0) => {
    const [x, z] = point(p, hex)
    return V(x + (p.dx || 0), h ? p.s * h : 0, z + (p.dz || 0))
  }

  const cells = []
  if (level.width) {
    for (let y = 0; y < level.width; y++)
      for (let x = 0; x < level.width; x++) cells.push(fromXY(level, x, y))
  } else
    for (let q = -n; q <= n; q++)
      for (let r = -n; r <= n; r++) if (inside({ q, r }, level)) cells.push({ q, r })
  const models = tileModels(hex)
  const { rim, soft, solid, pad } = models
  const tileLayers = []
  const wave = game.evolution && pathWave(game)
  const pathCells = new Map()
  function layer(geometry, side, color, outline = false) {
    const batch = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({ side }), cells.length)
    world.add(batch)
    batch.frustumCulled = false
    tileLayers.push({ batch, colors: [], outline, color })
    return batch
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
  layer(flatTile(hex, 0.44, 0.5), T.DoubleSide, () => 0x000000)
  layer(flatTile(hex, 0.411, 0.44), T.DoubleSide, () => level.width ? 0 : 0x09132a, true)
  const face = flatTile(hex, 0, 0.411)
  for (const s of level.dual ? [1, -1] : [1]) {
    const glossy = wave && game.paths.some((path) => path.face === (s === 1 ? 0 : 1))
    const surface = layer(glossy ? face.clone() : face, s === 1 ? T.FrontSide : T.BackSide, (q, r) => {
      const k = key({ q, r, s })
      if (!wave && game.lanes.has(k))
        return game.selected?.has(k) ? 0x00ccff : game.ends.has(k) ? 0x5599ff : 0x0044ff
      if (game.slow.has(k)) return 0xbb0000
      if (level.width && game.pads.has(k)) return 0x00cc00
      if (game.colors && s === 1) {
        const [x, y] = toXY(level, { q, r }),
          i = (y * level.width + x) * 3
        return '#' + game.colors.slice(i, i + 3)
      }
      if (game.pads.has(key({ q, r, s }))) return 0x00baff
      // Each region keeps its color in board coordinates as the player turns.
      const hue =
        (s === 1 ? 0.59 : 0.75) +
        0.082 * Math.sin(q * 0.27 + game.index) +
        0.058 * Math.sin(r * 0.28)
      const lightness = 0.257 + 0.066 * Math.cos((q - r) * 0.26) + 0.025 * ((q + r) & 1)
      return new T.Color().setHSL(hue, 0.65, lightness, T.SRGBColorSpace)
    })
    if (glossy) {
      const attr = reflectiveFloor(surface)
      let index = 0
      for (const { q, r } of cells) {
        if (!game.holes.has(holeKey({ q, r }))) pathCells.set(key({ q, r, s }), { attr, index: index++ })
      }
    }
  }

  const rims = []
  function updateRims() {
    let i = 0
    for (const k of game.holes) {
      const [q, r] = k.split(',').map(Number)
      if (!rims[i]) {
        rims[i] = rim.clone()
        world.add(rims[i])
      }
      rims[i++].position.copy(location({ q, r }))
    }
    while (rims.length > i) world.remove(rims.pop())
  }
  const pads = new Map(),
    obstacles = new Map(),
    gems = new Map()
  const markers = new Map(),
    stars = new Map(),
    refills = new Map()
  const mark = new T.Mesh(
    new T.BoxGeometry(0.25, 0.055, 0.25),
    new T.MeshBasicMaterial({ color: 0xddeeff }),
  )
  const red = new T.Mesh(
    new T.OctahedronGeometry(0.31),
    new T.MeshBasicMaterial({ color: 0xff2211 }),
  )
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      rad = i % 2 ? 0.16 : 0.38
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * rad, Math.cos(a) * rad)
  }
  const star = new T.Mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.07,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 1,
    }),
    new T.MeshBasicMaterial({ color: 0xeeeeff }),
  )
  let token = null
  const tokens = new Map()
  const editorLetters = []
  function updateLetter() {
    for (const item of tokens.values()) item.object.visible = false
    if (!game.letter) return
    token = tokens.get(game.piece)
    token.object.rotation.z = game.letter.s === 1 ? 0 : Math.PI
    token.object.position.copy(location(game.letter))
    token.object.userData.tile = game.letter
  }
  function extras(side, time, camera, pose) {
    const starts = side && camera && wave ? wave(time) : null
    const covered = new Set(pose?.body.map(key))
    if (pose?.oldTail) covered.add(key(pose.oldTail))
    if (pose?.contact?.marker) covered.add(pose.contact.k)
    let phase = 0
    for (const [k, obj] of markers) {
      const end = Number(game.ends.has(k))
      const fade = starts
        ? T.MathUtils.smoothstep(time - (starts.get(k) ?? Infinity), 0, 0.22)
        : Number(game.lanes.has(k))
      const cell = pathCells.get(k)
      if (cell) {
        const { attr, index } = cell
        const amount = Math.fround(starts ? fade * lastReveal : 0)
        if (attr.getX(index) !== amount || attr.getY(index) !== end) {
          attr.setXY(index, amount, end)
          attr.needsUpdate = true
        }
      }
      phase += 0.53
      obj.visible = fade > 0 && side === obj.userData.tile.s && !covered.has(k)
      if (!obj.visible) continue
      obj.scale.setScalar(fade * (1 + 0.55 * end))
      obj.position.y = side * (0.23 + 0.055 * Math.sin(time * 3 + phase))
      obj.rotation.set(0.46 * Math.sin(time * 2 + phase), time * 2.2 + phase, 0.32)
    }
    for (const [objects, active] of [
      [stars, game.stars],
      [refills, game.refills],
    ])
      for (const [k, obj] of objects) {
        obj.visible = side === obj.userData.tile.s && active.has(k) && !pose?.ended
        if (objects === stars && camera) {
          obj.quaternion.copy(camera.quaternion)
          obj.rotateZ(Math.sin(time * 3) * 0.24)
        } else obj.rotation.y = time * 2
      }
  }
  const nose = parts.head.clone(),
    chain = bodyMesh()
  nose.material = parts.head.material.clone()
  scene.add(nose, chain.obj)

  function syncMeshes(collection, keys, template, height) {
    for (const [k, obj] of collection) {
      if (keys.has(k) && obj.geometry === template(k).geometry) continue
      world.remove(obj)
      collection.delete(k)
    }
    for (const k of keys) {
      if (collection.has(k)) continue
      const [q, r, s] = k.split(',').map(Number)
      const obj = template(k).clone()
      obj.position.copy(location({ q, r, s }, height(k)))
      if (s < 0 && collection !== gems) obj.rotation.z = Math.PI
      obj.userData.tile = { q, r, s }
      world.add(obj)
      collection.set(k, obj)
    }
  }
  const unchanged = (a, b) => a && a.size === b.size && [...b].every((k) => a.has(k))
  function sync(next) {
    const holesChanged = !next || !unchanged(game.holes, next.holes)
    const padsChanged = !next || !unchanged(game.pads, next.pads)
    if (next) game = next
    if (level.width || holesChanged || padsChanged) terrain()
    if (holesChanged) updateRims()
    syncMeshes(
      obstacles,
      game.blocks,
      (k) => (game.hard.has(k) ? solid : soft),
      (k) => (game.hard.has(k) ? 0.45 : 0.36),
    )
    syncMeshes(
      pads,
      level.width ? new Set() : game.pads,
      () => pad,
      () => 0.04,
    )
    syncMeshes(
      gems,
      game.evolution ? new Set(game.evolution.sites) : game.gems,
      () => diamond,
      () => 0.46,
    )
    syncMeshes(
      markers,
      new Set(game.paths?.flatMap((p) => p.keys)),
      () => mark,
      () => 0.01,
    )
    syncMeshes(
      stars,
      game.stars,
      () => star,
      () => 0.48,
    )
    syncMeshes(
      refills,
      game.refills,
      () => red,
      () => 0.45,
    )
    if (game.letter && !tokens.has(game.piece)) {
      for (const c of new Set(game.map?.rules?.word === 'SNAKES' ? 'SNAKES' : game.piece)) {
        const item = letterPickup(c)
        world.add(item.object)
        tokens.set(c, item)
      }
    }
    updateLetter()
    if (!game.map) {
      for (const item of editorLetters) item.object.visible = false
      game.letters
        .slice(0, -1)
        .reverse()
        .forEach((tile, i) => {
          if (!editorLetters[i]) {
            const item = letterPickup('SNAKES'[i + 1])
            editorLetters.push(item)
            world.add(item.object)
          }
          const obj = editorLetters[i].object
          obj.userData.tile = tile
          obj.position.copy(location(tile))
          obj.rotation.z = tile.s < 0 ? Math.PI : 0
        })
    }
  }
  sync()
  function animateLetter(time, eye) {
    const center = token.object.position
    let dx = eye.x - center.x,
      dz = eye.z - center.z
    if (game.level.topology === 'infinite') {
      const h = game.level.width,
        w = h * (hex ? Math.sqrt(0.75) : 1)
      dx -= Math.round(dx / w) * w
      dz -= Math.round(dz / h) * h
    }
    token.animate(time, Math.atan2(dx * game.letter.s, dz))
  }

  function overview(side, eye, time, editing = false) {
    reveal(1)
    extras(side, time)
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
    editorLetters.forEach((item, i) => {
      const tile = item.object.userData.tile
      item.object.visible = i < game.letters.length - 1 && tile.s === side
      if (item.object.visible) item.animate(time, 0)
    })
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
    for (const object of [scene, soft, solid, pad, rim, mark, star, red]) object.traverse(collect)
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
    world,
    extras,
    updateLetter,
    editorLetters,
    pads,
    scene,
    location,
    reveal,
    rims,
    obstacles,
    markers,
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
