// Version 1 stores rows in axial (q,r) order. Both faces share the same projection.
import { key, holeKey, fromXY, toXY, moved, directions } from './grid.js'

export const tiles = {
  '.': 'Erase',
  '*': 'Food',
  '#': 'Wall',
  x: 'Block',
  O: 'Hole',
  '>': 'Boost',
  '+': 'Boost + food',
  '<': 'Slow',
  A: 'Star',
  B: 'Boost Up',
  L: 'Letter',
  S: 'Start',
}
export const limits = { square: [7, 31], hex: [3, 15] }
export function geometry({ grid, size, version, topology }) {
  const hex = grid === 'hex'
  if (version === 2) return { hex, size: Math.floor(size / 2), width: size, topology }
  return { hex, size: hex ? size : (size - 1) / 2 }
}
function firstQ(n, r, hex) {
  return hex ? Math.max(-n, -n - r) : -n
}
export function* cells(map) {
  if (map.version === 2) {
    const level = geometry(map)
    for (let y = 0; y < map.size; y++) for (let x = 0; x < map.size; x++) yield fromXY(level, x, y)
    return
  }
  const { size: n, hex } = geometry(map)
  for (let r = -n; r <= n; r++)
    for (let q = firstQ(n, r, hex); q <= -firstQ(n, -r, hex); q++) yield { q, r }
}
function offset(map, q, r) {
  if (map.version === 2) return toXY(geometry(map), { q, r }).reverse()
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

export function course(grid, size, topology = 'infinite') {
  checkCourse(grid, size, topology)
  const rows = Array(size).fill('.'.repeat(size))
  const map = {
    version: 2,
    name: 'Untitled',
    grid,
    size,
    topology,
    time: 60,
    speed: 3,
    colors: Array.from({ length: size }, (_, i) =>
      ['018', '025', '034', '043', '052', '061', '043', '025'][i % 8].repeat(size),
    ).join(''),
    faces: [rows, rows.slice()],
    sites: [],
    paths: [],
    rules: { serial: 0, respawn: 10, cycle: false, target: 8, finish: 3, word: 'NGAGE' },
  }
  put(map, 0, 0, 0, 'S')
  return map
}
function checkCourse(grid, size, topology) {
  if (!['hex', 'square'].includes(grid) || !['bordered', 'infinite'].includes(topology))
    throw Error('Invalid grid or edge mode.')
  if (!Number.isInteger(size) || size < 7 || size > 32) throw Error('Choose 7–32 tiles per side.')
  if (grid === 'hex' && topology === 'infinite' && size % 2)
    throw Error('Looping hex grids need an even width.')
}
export function adjacent(level, a, b) {
  return directions(level).some((_, i) => {
    const p = moved(fromXY(level, ...a), i, level, new Set())
    return p && p.s === 1 && key(p) === key(fromXY(level, ...b))
  })
}
function layers(map, playable) {
  const { size, sites, paths, rules, colors } = map
  const level = geometry(map)
  if (
    colors !== undefined &&
    (typeof colors !== 'string' || colors.length !== 3 * size * size || /[^a-f0-9]/i.test(colors))
  )
    throw Error('Invalid floor colors.')
  if (
    !Array.isArray(sites) ||
    sites.length > 2 * size * size ||
    !Array.isArray(paths) ||
    paths.length > 64
  )
    throw Error('Invalid course layers.')
  function clear(x, y, f) {
    if (
      ![x, y, f].every(Number.isInteger) ||
      ![0, 1].includes(f) ||
      x < 0 ||
      y < 0 ||
      x >= size ||
      y >= size ||
      '#xO'.includes(map.faces[f][y][x])
    )
      throw Error('Place sites and paths on open tiles.')
  }
  for (const site of sites) {
    if (!Array.isArray(site) || site.length !== 3) throw Error('Invalid site.')
    clear(...site)
  }
  if (new Set(sites.map(String)).size !== sites.length) throw Error('Duplicate site.')
  const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max
  if (
    !rules ||
    !int(rules.target, 1, 9999) ||
    !int(rules.finish, 0, 100) ||
    !int(rules.serial, 0, sites.length) ||
    !int(rules.respawn, 0, 600) ||
    typeof rules.cycle !== 'boolean' ||
    !['NGAGE', 'SNAKES'].includes(rules.word)
  )
    throw Error('Check target, serial sites, respawn and path bonus.')
  const ids = new Set()
  for (const { id, face, cells, requires } of paths) {
    if (
      typeof id !== 'string' ||
      !/^[A-Za-z][A-Za-z0-9_-]{0,11}$/.test(id) ||
      ids.has(id) ||
      ![0, 1].includes(face)
    )
      throw Error('Invalid or duplicate path ID.')
    ids.add(id)
    if (
      !Array.isArray(cells) ||
      cells.length > size * size ||
      new Set(cells.map(String)).size !== cells.length
    )
      throw Error('Use each tile once per path.')
    if (playable && cells.length < 2) throw Error('Each path needs at least two tiles.')
    cells.forEach((p, i) => {
      if (!Array.isArray(p) || p.length !== 2) throw Error('Invalid path cell.')
      clear(...p, face)
      if (i && !adjacent(level, cells[i - 1], p))
        throw Error('Join adjacent tiles on path ' + id + '.')
    })
    const seen = new Set([id])
    let gate = requires
    while (typeof gate === 'string') {
      const parent = paths.find((p) => p.id === gate)
      if (!parent || seen.has(gate)) throw Error('Check dependencies for ' + id + '.')
      seen.add(gate)
      gate = parent.requires
    }
    const unreachable = !sites.length || (!rules.respawn && gate > sites.length)
    if (!int(gate, 0, 9999) || (playable && gate && unreachable))
      throw Error('Check the green pickup requirement.')
  }
  if (playable && !sites.length && !paths.length) throw Error('Add an Energy-Up or a path to play.')
  if (
    playable &&
    (!sites.length || !rules.respawn) &&
    (!paths.length || !rules.cycle) &&
    paths.reduce((n, p) => n + p.cells.length - 1 + rules.finish, sites.length) < rules.target
  )
    throw Error('Target exceeds available pickup and path progress.')
}

// Reject corrupt or unsupported documents before creating any meshes. Drafts
// may be empty so the editor can save partially built courses.
export function validate(map, playable = false) {
  const modern = map?.version === 2
  if (!modern && map?.version !== 1) throw Error('Unsupported map version.')
  const { grid, size, name, faces, time, speed } = map
  if (modern) checkCourse(grid, size, map.topology)
  else checkSize(grid, size)
  if (typeof name !== 'string' || !name.trim() || name.length > 24)
    throw Error('Give the map a name of up to 24 characters.')
  if (!Number.isInteger(time) || time < 15 || time > 600)
    throw Error('Set a timer from 15 to 600 seconds.')
  if (!Number.isFinite(speed) || speed < 1 || speed > (modern ? 9 : 5))
    throw Error('Invalid movement speed.')
  const { size: n, hex } = geometry(map)
  if (!Array.isArray(faces) || ![1, 2].includes(faces.length))
    throw Error('Expected one or two faces.')
  if (modern && faces.length !== 2) throw Error('Use two faces.')
  for (const rows of faces) {
    if (!Array.isArray(rows) || rows.length !== (modern ? size : 2 * n + 1))
      throw Error('Incorrect row count.')
    for (const [i, row] of rows.entries()) {
      if (
        typeof row !== 'string' ||
        row.length !== (modern ? size : 2 * n + 1 - (hex ? Math.abs(i - n) : 0))
      )
        throw Error('Incorrect row length.')
      for (const code of row)
        if (!Object.hasOwn(tiles, code) || (modern ? '*+' : '<AB').includes(code))
          throw Error('Unknown tile.')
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
      if (![1, 2].every((d) => (modern ? ['.', '>', '<'] : ['.']).includes(at(map, 0, q, r + d))))
        throw Error('Leave two empty tiles behind the start.')
    }
    for (const code of [a, b]) {
      if (code === 'L') letters++
      if (code === '*' || code === '+') gems++
    }
  }
  if (starts !== 1) throw Error('A map needs exactly one start.')
  if (modern) {
    layers(map, playable)
    if (letters > (map.rules.word === 'SNAKES' ? 6 : 1)) throw Error('Too many bonus letters.')
    return map
  }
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
      typeof map.hint === 'string'
        ? map.hint
        : map.version === 2
          ? 'Empty the blue bar before time runs out.'
          : 'Collect the green diamonds before time runs out.',
  }
}
export function decode(map) {
  validate(map, true)
  return readTiles(map)
}

// Drafts have valid rows even while the name, timer or food are incomplete.
export function readTiles(map) {
  const data = {
    level: describe(map),
    letter: null,
    letters: [],
    colors: map.colors,
    lanes: new Set(),
    ends: new Set(),
  }
  for (const field of ['blocks', 'hard', 'gems', 'pads', 'holes', 'slow', 'stars', 'refills'])
    data[field] = new Set()
  for (const { q, r } of cells(map)) {
    for (let face = 0; face < map.faces.length; face++) {
      const code = at(map, face, q, r)
      const tile = { q, r, s: face ? -1 : 1 },
        k = key(tile)
      if (code === 'S') data.start = { ...tile, dir: 0 }
      if (code === 'L') {
        data.letter = tile
        data.letters.push(tile)
      }
      if (code === '<') data.slow.add(k)
      if (code === 'A') data.stars.add(k)
      if (code === 'B') data.refills.add(k)
      if (code === 'O') data.holes.add(holeKey(tile))
      if (code === '#' || code === 'x') data.blocks.add(k)
      if (code === '#') data.hard.add(k)
      if (code === '>' || code === '+') data.pads.add(k)
      if (code === '*' || code === '+') data.gems.add(k)
    }
  }
  if (map.version === 2) {
    for (const p of map.sites) data.gems.add(key(fromXY(data.level, ...p)))
    data.paths = map.paths.map((path) => ({
      ...path,
      keys: path.cells.map((p) => key(fromXY(data.level, ...p, path.face))),
    }))
    for (const path of data.paths)
      path.keys.forEach((k, i) => {
        data.lanes.add(k)
        if (i === 0 || i === path.keys.length - 1) data.ends.add(k)
      })
  }
  return data
}
