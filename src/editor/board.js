import { populatePalette } from './palette.js'
import * as T from 'three'
import { readTiles, at, tiles } from '../maps/format.js'
import { createPlayfield } from '../playfield.js'
import { flatTile } from '../tiles.js'
import { frameCamera, rotate, pickTile, sideOf, zoomAt } from './camera.js'
import { gestures } from './gestures.js'

import { toXY } from '../maps/grid.js'
function dataForLetter(map, tile, side) {
  if (map.rules?.word !== 'SNAKES' || at(map, side < 0 ? 1 : 0, tile.q, tile.r) !== 'L') return ''
  const order = readTiles(map).letters.reverse()
  const index = order.findIndex((p) => p.q === tile.q && p.r === tile.r && p.s === side)
  return 'Letter ' + (index + 1) + ' · ' + map.rules.word[index]
}
function dataFor(map, draft) {
  const data = { ...readTiles(map), index: -1, piece: map.rules?.word[0] ?? 'N' }
  data.selected = new Set(data.paths?.[draft.pathIndex]?.keys)
  return data
}

// Borrow the existing WebGL canvas for the lifetime of an editing session.
// The active draft, camera and undo history survive a playtest.
export function mountBoard(viewport, draft, view, graphics, ui) {
  const { renderer, parts, diamond, resize } = graphics
  const canvas = renderer.domElement
  viewport.prepend(canvas)
  canvas.classList.add('map-board')
  canvas.setAttribute('aria-label', '3D map. Click to place a tile or drag to rotate.')
  const map = draft.map
  const data = dataFor(map, draft)
  const level = data.level
  const field = createPlayfield(data, parts, diamond)
  populatePalette(viewport.closest('.workbench'), graphics, field.models, level.hex)
  const camera = new T.PerspectiveCamera(27, 1, 0.1, 1000)
  const highlight = new T.Mesh(
    flatTile(level.hex, 0.41, 0.49),
    new T.MeshBasicMaterial({
      color: 0x72fff0,
      side: T.DoubleSide,
      depthTest: false,
      transparent: true,
    }),
  )
  highlight.renderOrder = 5
  highlight.visible = false
  field.scene.add(highlight)
  const caption = viewport.querySelector('.tile-info')
  let side = sideOf(view),
    width,
    height,
    animation,
    dirty = false,
    lastTile
  let targets = []
  function clearHover() {
    highlight.visible = false
    caption.hidden = true
  }
  function updateCamera() {
    frameCamera(camera, view, level, width, height)
    const next = sideOf(view)
    if (next !== side) {
      side = next
      targets = []
      ui.refresh()
    }
    clearHover()
  }
  function draw(ms) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    if (w !== width || h !== height) {
      width = w
      height = h
      const dpr = Math.min(devicePixelRatio, 2, 1800 / Math.max(w, h))
      renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false)
      updateCamera()
    }
    if (animation) {
      animation.start ??= ms
      const t = Math.min(1, (ms - animation.start) / 350)
      view.pitch = T.MathUtils.lerp(animation.from, animation.to, t * t * (3 - 2 * t))
      if (t === 1) animation = null
      updateCamera()
    }
    if (dirty) {
      field.sync(dataFor(map, draft))
      dirty = false
    }
    field.overview(side, camera.position, ms / 1000, true)
    targets = [
      ...field.obstacles.values(),
      ...field.gems.values(),
      field.token?.object,
      ...field.editorLetters.map((item) => item.object),
    ].filter((obj) => obj?.visible)
    renderer.render(field.scene, camera)
  }
  function hit(x, y, meshes = true) {
    if (x === undefined || animation || !width || Math.abs(Math.sin(view.pitch)) < 0.2) return null
    const rect = canvas.getBoundingClientRect()
    const u = (2 * (x - rect.left)) / rect.width - 1,
      v = 1 - (2 * (y - rect.top)) / rect.height
    if (Math.abs(u) > 1 || Math.abs(v) > 1) return null
    return pickTile(camera, level, side, u, v, meshes ? targets : [])
  }
  function hover(x, y) {
    const tile = hit(x, y)
    if (!tile) return clearHover()
    const { q, r } = tile
    highlight.position.copy(field.location({ q, r, s: side }))
    highlight.visible = true
    const code = at(map, side === 1 ? 0 : 1, q, r)
    caption.textContent = (code === '.' ? 'Tile' : tiles[code]) + ' · ' + q + ', ' + r
    if (level.width) {
      const [x, y] = toXY(level, tile),
        f = side === 1 ? 0 : 1
      const i = map.sites.findIndex((p) => p[0] === x && p[1] === y && p[2] === f)
      const letter = dataForLetter(map, tile, side)
      const ids = map.paths
        .filter((p) => p.face === f && p.cells.some((c) => c[0] === x && c[1] === y))
        .map((p) => p.id)
      caption.textContent = [
        x + ', ' + y,
        code === '.' ? '' : letter || tiles[code],
        i >= 0 ? 'Site ' + (i + 1) : '',
        ...ids,
      ]
        .filter(Boolean)
        .join(' · ')
    }
    caption.hidden = false
  }
  function zoom(factor, x, y) {
    zoomAt(view, factor, x, y)
    updateCamera()
    ui.refresh()
  }
  function flip(to) {
    if (animation || !level.dual || to === side) return
    // Reflect about the nearest edge-on angle and retain the yaw and zoom.
    const edge = Math.round(view.pitch / Math.PI) * Math.PI
    animation = { from: view.pitch, to: 2 * edge - view.pitch }
    clearHover()
  }
  const disconnect = gestures(canvas, {
    mode: () => view.mode,
    busy: () => !!animation,
    hover,
    zoom,
    begin() {
      draft.begin()
      lastTile = null
    },
    paint(x, y, erase) {
      const tile = hit(x, y, !lastTile)
      if (!tile || (lastTile && tile.q === lastTile.q && tile.r === lastTile.r)) return
      lastTile = tile
      const message = draft.paint(side === 1 ? 0 : 1, tile.q, tile.r, erase ? '.' : ui.brush())
      if (!message) dirty = true
      ui.feedback(message)
      clearHover()
    },
    commit() {
      draft.commit()
      ui.refresh()
    },
    drag(mode, dx, dy) {
      if (mode === 'pan') {
        view.x += dx / width
        view.y += dy / height
      } else {
        rotate(view, dx / Math.min(width, height), dy / height, level.dual)
      }
      updateCamera()
    },
    release() {
      // Avoid stranding the player exactly edge-on with no pickable surface.
      const edge = Math.round(view.pitch / Math.PI) * Math.PI
      if (Math.abs(view.pitch - edge) < 0.38) {
        animation = { from: view.pitch, to: edge + Math.sign(Math.cos(edge)) * side * 0.55 }
      }
    },
  })
  draw(0)
  return {
    draw,
    flip,
    zoom,
    invalidate() {
      dirty = true
      clearHover()
    },
    reset() {
      animation = null
      updateCamera()
    },
    dispose() {
      disconnect()
      field.dispose()
      canvas.classList.remove('map-board')
      canvas.removeAttribute('aria-label')
      canvas.style.cursor = ''
      document.body.prepend(canvas)
      resize()
    },
  }
}
