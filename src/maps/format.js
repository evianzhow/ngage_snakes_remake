// Version 1 stores rows in axial (q,r) order. Both faces share the same projection.
import { key, holeKey } from './grid.js'

export const tiles = {
  '.': 'Erase',
  '*': 'Food',
  '#': 'Wall',
  x: 'Block',
  O: 'Hole',
  '>': 'Boost',
  '+': 'Boost + food',
  L: 'Letter',
  S: 'Start',
}
export const limits = { square: [7, 31], hex: [3, 15] }
export function geometry({ grid, size }) {
  const hex = grid === 'hex'
  return { hex, size: hex ? size : (size - 1) / 2 }
}
function firstQ(n, r, hex) {
  return hex ? Math.max(-n, -n - r) : -n
}
export function* cells(map) {
  const { size: n, hex } = geometry(map)
  for (let r = -n; r <= n; r++)
    for (let q = firstQ(n, r, hex); q <= -firstQ(n, -r, hex); q++) yield { q, r }
}
function offset(map, q, r) {
  const { size: n, hex } = geometry(map)
  return [r + n, q - firstQ(n, r, hex)]
}
export function at(map, face, q, r) {
  const [row, column] = offset(map, q, r)
  return map.faces[face]?.[row]?.[column]
}
export function put(map, face, q, r, code) {
  const [row, column] = offset(map, q, r)
  const line = map.faces[face][row]
  map.faces[face][row] = line.slice(0, column) + code + line.slice(column + 1)
}
export function checkSize(grid, size) {
  if (typeof grid !== 'string' || !Object.hasOwn(limits, grid)) throw Error('Choose Square or Hex.')
  const [min, max] = limits[grid]
  if (!Number.isInteger(size) || size < min || size > max)
    throw Error(`Enter a whole number from ${min} to ${max}.`)
}
export function blank(grid, size) {
  checkSize(grid, size)
  const map = { version: 1, name: 'Untitled', grid, size, time: 90, speed: 2.4, faces: [] }
  const { size: n, hex } = geometry(map)
  const rows = []
  for (let r = -n; r <= n; r++) rows.push('.'.repeat(2 * n + 1 - (hex ? Math.abs(r) : 0)))
  map.faces = [rows, rows.slice()]
  put(map, 0, n % 1, n - 2, 'S')
  return map
}

// Reject corrupt or unsupported documents before creating any meshes. Drafts
// may be empty so the editor can save partially built courses.
export function validate(map, playable = false) {
  if (map?.version !== 1) throw Error('Unsupported map version.')
  const { grid, size, name, faces, time, speed } = map
  checkSize(grid, size)
  if (typeof name !== 'string' || !name.trim() || name.length > 24)
    throw Error('Give the map a name of up to 24 characters.')
  if (!Number.isInteger(time) || time < 15 || time > 600)
    throw Error('Set a timer from 15 to 600 seconds.')
  if (!Number.isFinite(speed) || speed < 1 || speed > 5) throw Error('Invalid movement speed.')
  const { size: n, hex } = geometry(map)
  if (!Array.isArray(faces) || ![1, 2].includes(faces.length))
    throw Error('Expected one or two faces.')
  for (const rows of faces) {
    if (!Array.isArray(rows) || rows.length !== 2 * n + 1) throw Error('Incorrect row count.')
    for (const [i, row] of rows.entries()) {
      if (typeof row !== 'string' || row.length !== 2 * n + 1 - (hex ? Math.abs(i - n) : 0))
        throw Error('Incorrect row length.')
      for (const code of row) if (!Object.hasOwn(tiles, code)) throw Error('Unknown tile.')
    }
  }
  let starts = 0,
    letters = 0,
    gems = 0
  for (const { q, r } of cells(map)) {
    const a = at(map, 0, q, r),
      b = at(map, 1, q, r)
    if ((a === 'O') !== (b === 'O')) throw Error('A hole must be open on both faces.')
    if (b === 'S') throw Error('Place the start on the top face.')
    if (a === 'S') {
      starts++
      if (at(map, 0, q, r + 1) !== '.' || at(map, 0, q, r + 2) !== '.')
        throw Error('Leave two empty tiles behind the start.')
    }
    for (const code of [a, b]) {
      if (code === 'L') letters++
      if (code === '*' || code === '+') gems++
    }
  }
  if (starts !== 1) throw Error('A map needs exactly one start.')
  if (letters > 1) throw Error('Use one bonus letter per map.')
  if (playable && !gems) throw Error('Add at least one food diamond to play.')
  return map
}

export function describe(map) {
  return {
    ...geometry(map),
    name: map.name,
    time: map.time,
    speed: map.speed,
    dual: map.faces.length === 2,
    hint:
      typeof map.hint === 'string' ? map.hint : 'Collect the gold diamonds before time runs out.',
  }
}
export function decode(map) {
  validate(map, true)
  return readTiles(map)
}

// Drafts have valid rows even while the name, timer or food are incomplete.
export function readTiles(map) {
  const data = { level: describe(map), letter: null }
  for (const field of ['blocks', 'hard', 'gems', 'pads', 'holes']) data[field] = new Set()
  for (const { q, r } of cells(map)) {
    for (let face = 0; face < map.faces.length; face++) {
      const code = at(map, face, q, r)
      const tile = { q, r, s: face ? -1 : 1 },
        k = key(tile)
      if (code === 'S') data.start = { ...tile, dir: 0 }
      if (code === 'L') data.letter = tile
      if (code === 'O') data.holes.add(holeKey(tile))
      if (code === '#' || code === 'x') data.blocks.add(k)
      if (code === '#') data.hard.add(k)
      if (code === '>' || code === '+') data.pads.add(k)
      if (code === '*' || code === '+') data.gems.add(k)
    }
  }
  return data
}
