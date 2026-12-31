import { periodic } from './periodic.js'
import * as T from 'three'
import { holeKey } from './maps/grid.js'
import { align, createPlayfield } from './playfield.js'
import { fragments } from './fragments.js'
import { victoryLap, retract } from './finish.js'

const deathDuration = 1.55

const V = (...args) => new T.Vector3(...args)
const smooth = (x) => x * x * (3 - 2 * x)
const forward = (a) => V(Math.sin(a), 0, -Math.cos(a))
const yAxis = V(0, 1, 0)
const approach = 0.32
const pitch = (u, hole) => Math.PI * smooth(hole ? Math.max(0, (u - approach) / (1 - approach)) : u)

// One translucent chevron in the XZ plane, outside the repeated terrain.
function targetArrow() {
  const shape = new T.Shape()
  shape.moveTo(0, 0.32)
  shape.lineTo(0.38, -0.23)
  shape.lineTo(0, -0.065)
  shape.lineTo(-0.38, -0.23)
  shape.closePath()
  const mesh = new T.Mesh(
    new T.ShapeGeometry(shape).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0xffce52,
      transparent: true,
      opacity: 0.65,
      side: T.DoubleSide,
      depthWrite: false,
      depthTest: false,
    }),
  )
  mesh.renderOrder = 3
  mesh.visible = false
  return mesh
}

export function createArena(game, parts, diamond, previewDuration = 0) {
  const field = createPlayfield(game, parts, diamond)
  const { scene, location, reveal, rims, gems, obstacles, animateLetter, nose, chain, dispose } =
    field
  let repeat, lap, lapTime = 0, death = 0, burst = 0
  const camera = new T.PerspectiveCamera(62, 1, 0.08, 80)
  const { size: n, hex } = game.level
  const angle = (2 * Math.PI) / game.dirs
  const cut = new T.Plane()
  const debris = fragments()
  // Preserve the head's own depth ordering during the flip. Its tail still
  // disappears behind the board as each link reaches the opening.
  nose.renderOrder = 2
  nose.onBeforeRender = (renderer) => {
    if ((lap?.pose ?? game).flipping) renderer.clearDepth()
  }
  const arrow = targetArrow()
  scene.add(debris.mesh, arrow)
  let bearing = 0,
    t = 0,
    shake = 0,
    side = 1
  function fracture(contact) {
    const { kind, k, tile } = contact
    const dir = forward(tile.dir * angle)
    // A pickup and a floating square may share a tile. Shatter both meshes
    // at the same nose contact, without granting any extra path credit.
    if (contact.marker) {
      const square = field.markers.get(k)
      if (square?.visible) debris.burst(square, { ...contact, kind: 'marker' }, dir)
    }
    const source =
      kind === 'gem' ? gems.get(k) : kind === 'piece' ? field.token.glyph : obstacles.get(k)
    if (source) debris.burst(source, contact, dir)
    if (kind === 'block' || kind === 'solid') shake = 0.13
  }
  function edgePoint(from, to, u) {
    if (!to) return location(from, 0.018).addScaledVector(forward((lap?.pose ?? game).dir * angle), u * 0.4)
    if (from.s === to.s) return location(from, 0.018).lerp(location(to, 0.018), u)
    const hole = holeKey(from) !== holeKey(to)
    if (hole && u < approach) {
      const center = location(to, 0.018)
      center.y *= -1
      return location(from, 0.018).lerp(center, u / approach)
    }
    const a = pitch(u, hole)
    const p = location(to, 0.018)
    p.y *= -Math.cos(a)
    return p.addScaledVector(forward(to.dir * angle), -Math.sin(a) * (hole ? 0.31 : 0.64))
  }
  // Keep the center tile at the optical center. Fit the entire rotation once
  // per aspect ratio, so the corners never move the pivot or change the zoom.
  const mini = new T.PerspectiveCamera(30, 1, 0.1, 200)
  const pivot = V(0, 0, 0)
  const radius = hex && !game.level.width ? n + 1 / Math.sqrt(3) : (n + 0.5) * Math.SQRT2
  const distance = radius * 6
  const elevation = 0.68
  const orbit = distance * Math.cos(elevation)
  const height = distance * Math.sin(elevation)
  // Horizontal tangent to the swept sphere and lowest point of the near rim.
  const horizontal = radius / Math.sqrt(distance ** 2 - radius ** 2)
  const vertical = (radius * Math.sin(elevation)) / (distance - radius * Math.cos(elevation))
  let previewAspect = 0
  function preview(renderer, ratio, phase) {
    const azimuth = 0.26 + phase * Math.PI * 0.88
    mini.position.set(orbit * Math.sin(azimuth), height, orbit * Math.cos(azimuth)).add(pivot)
    mini.lookAt(pivot)
    if (previewAspect !== ratio) {
      previewAspect = mini.aspect = ratio
      // Reserve space above and below for the level title and hint.
      const halfView = Math.max(horizontal / (0.86 * ratio), vertical / 0.56)
      mini.fov = T.MathUtils.radToDeg(2 * Math.atan(halfView))
      mini.updateProjectionMatrix()
    }
    field.overview(1, mini.position, phase * previewDuration)
    field.reveal(0)
    nose.visible = false
    for (const item of field.world.children) item.visible = !!item.isInstancedMesh
    mini.position.multiplyScalar(0.25)
    mini.lookAt(pivot)
    renderer.render(scene, mini)
    nose.visible = true
    chain.obj.visible = true
    nose.scale.setScalar(1)
    field.token?.object.scale.setScalar(1)
  }
  function draw(renderer, dt, ratio, tutorial = false) {
    if (game.ended === 'won') {
      lap ??= victoryLap(game)
      lap.advance(dt)
      lapTime += dt
    } else if (game.ended) death += dt
    renderPose(renderer, dt, ratio, lap?.pose ?? game, tutorial)
  }
  function renderPose(renderer, dt, ratio, game, tutorial) {
    field.updateLetter()
    const token = field.token
    t += dt
    const body = game.body,
      head = body[0],
      p = game.progress
    // The arc has already rotated the view by a half turn on landing.
    if (head.s !== side) bearing += Math.PI
    side = head.s
    if (game.countdown > 1.55) bearing = game.dir * angle
    const delta = game.dir * angle - bearing
    bearing += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 13))
    const roll = game.flipping ? pitch(p, game.dropping) : 0
    const dir = forward(bearing)
    const up = V(0, head.s * Math.cos(roll), 0).addScaledVector(dir, Math.sin(roll))
    const view = dir
      .clone()
      .multiplyScalar(Math.cos(roll))
      .addScaledVector(yAxis, -head.s * Math.sin(roll))
    const pos = edgePoint(head, game.next, p)
    const pan = smooth(Math.min(1, lapTime / 1.2))
    const dist = (ratio < 0.85 ? 4.2 : 3.7) + pan * 1.7 + smooth(Math.min(1, death / 0.6))
    camera.fov = 62 + 4 * (game.velocity - 1)
    camera.aspect = ratio
    camera.position
      .copy(pos)
      .addScaledVector(up, dist * 1.12)
      .addScaledVector(view, -dist)
    camera.up.copy(up)
    const target = pos.clone().addScaledVector(view, 1.35)
    if (shake > 0) {
      target.x += Math.sin(t * 88) * shake
      shake -= dt
    }
    const intro = tutorial ? 1 : 1 - Math.max(0, game.countdown) / 2.5
    const fly = smooth(T.MathUtils.clamp(intro * 1.18, 0, 1))
    const color = smooth(T.MathUtils.clamp((intro - 0.32) / 0.58, 0, 1))
    reveal(color)
    for (const rim of rims) rim.visible = color > 0.12
    // Peel back the lip beyond the opening while the camera passes through
    // the board. The pivot is always perpendicular to the entry direction.
    const transit = game.dropping && roll > 0 && roll < Math.PI
    if (transit) {
      const close = smooth(T.MathUtils.clamp((roll - 0.15) / 1.24, 0, 1))
      const open = smooth(T.MathUtils.clamp((Math.PI - roll) / 0.54, 0, 1))
      const offset = 0.94 + 32 * (1 - close * open) ** 3
      cut.normal.copy(dir).negate()
      cut.constant = dir.dot(location(game.next)) + offset
      renderer.clippingPlanes = [cut]
    }
    if (fly < 1) {
      const sweep = (1 - fly) * 1.27
      camera.position
        .sub(pos)
        .applyAxisAngle(up, sweep)
        .multiplyScalar(1 + (1 - fly) * 0.76)
        .add(pos)
      target.lerp(V(0, 0, 0), 1 - fly)
    }
    // Switch objects at the same instant the camera sees the reverse face.
    const faceSide = camera.position.y < 0 ? -1 : 1
    for (const pad of field.pads.values())
      pad.visible = color > 0.12 && pad.userData.tile.s === faceSide
    camera.lookAt(target)
    field.extras(color > 0.12 ? faceSide : 0, t, camera, game)
    if (lap) {
      // Keep the travelling head clear of the centered result buttons.
      const wide = ratio > 1.1
      camera.setViewOffset(ratio, 1, wide ? ratio * pan * 0.34 : 0, wide ? 0 : -pan * 0.34, ratio, 1)
    }
    if (game.level.topology === 'infinite') {
      repeat ??= periodic(scene, field.world, game.level)
      camera.far = 26
    }
    camera.updateProjectionMatrix()
    nose.position.copy(pos)
    align(nose, view, up)
    const heading = game.evolution?.bearing(pos)
    arrow.visible = heading != null
    if (arrow.visible) {
      arrow.rotation.y = -heading
      arrow.position.copy(pos).addScaledVector(forward(heading), 1.12)
      arrow.position.y = head.s * 0.12
    }
    const nodes = [{ p: pos, up, distance: 0 }]
    // Each pair follows the same edge as the head, in reverse order.
    const history = [game.next, ...body]
    if (game.oldTail) history.push(game.oldTail)
    for (let i = 1; i < history.length; i++) {
      const from = history[i],
        to = history[i - 1]
      const finish = game.oldTail && i === history.length - 1 ? p : 0
      const start = i === 1 ? p : 1
      const across = to && from.s !== to.s
      const hole = across && holeKey(from) !== holeKey(to)
      const slices = across ? [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, approach, 0.2, finish] : [finish]
      for (const u of slices) {
        if (u > start || u < finish) continue
        const pt = edgePoint(from, to, u)
        if (pt.distanceToSquared(nodes.at(-1).p) < 0.00001) continue
        let normal = V(0, from.s, 0)
        if (across) {
          const heading = forward(to.dir * angle)
          const a = pitch(u, hole)
          normal.multiplyScalar(Math.cos(a)).addScaledVector(heading, -Math.sin(a))
        }
        nodes.push({
          p: pt,
          up: normal,
          distance: p + i - 1 - u,
          joint: u === 0,
          swell: from.swell && u === 0,
        })
      }
    }
    if (death) retract(nodes, smooth(Math.min(1, death / 0.48)))
    chain.update(nodes)
    if (death >= 0.48 && burst === 0) {
      debris.burst(nose, { kind: 'snake', tile: head, velocity: 1 }, view)
      nose.visible = false
      burst++
    }
    if (death >= 0.6 && burst === 1) {
      debris.burst(chain.obj, { kind: 'snake', tile: head, velocity: 0 }, view)
      chain.obj.visible = false
      burst++
    }
    const breaking = game.contact?.k
    if (token)
      token.object.visible =
        game.contact?.kind !== 'piece' &&
        !game.gotPiece &&
        color > 0.12 &&
        game.letter.s === faceSide
    if (token?.object.visible) animateLetter(t, camera.position)
    let j = 0
    for (const [k, m] of gems) {
      m.visible =
        k !== breaking && color > 0.12 && game.gems.has(k) && faceSide === m.userData.tile.s
      m.rotation.y = t * 1.4 + j++ * 0.15
      m.scale.setScalar(0.425 * color)
    }
    for (const [k, b] of obstacles)
      b.visible =
        (k !== breaking || game.hard.has(k)) &&
        game.blocks.has(k) &&
        b.userData.tile.s === faceSide &&
        color > 0.12 &&
        (!transit || b.position.distanceTo(pos.clone().sub(V(head.dx || 0, 0, head.dz || 0))) > 3.5)
    if (lap) {
      for (const m of gems.values()) m.visible = false
      if (token) token.object.visible = false
    }
    if (repeat) repeat(camera)
    if (death >= deathDuration) debris.mesh.visible = false
    else debris.update(dt)
    renderer.render(scene, camera)
    if (transit) renderer.clippingPlanes = []
  }
  return {
    get deathFinished() {
      return death >= deathDuration
    },
    draw,
    preview,
    dispose,
    fracture,

    hit() {
      shake = 0.23
    },
  }
}
