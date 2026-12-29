// Axial coordinates, ordered clockwise as seen from the top face.
const SQUARE = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
const HEX = [
  [0, -1],
  [1, -1],
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
]
export const key = ({ q, r, s }) => [q, r, s].join(',')
export const same = (a, b) => a.q === b.q && a.r === b.r && a.s === b.s
export const point = ({ q, r }, hex) => (hex ? [q * Math.sqrt(0.75), r + q * 0.5] : [q, r])
export const wrap = (n, m) => ((n % m) + m) % m
// Atlas rows are offset downward on odd columns. Use axial coordinates for
// movement, folding only for identity and carrying the winding for rendering.
export function fromXY(level, x, y, face = 0) {
  const n = level.size
  return {
    q: x - n,
    r: y - n + (level.hex ? Math.floor(n / 2) - Math.floor(x / 2) : 0),
    s: face ? -1 : 1,
  }
}
export function toXY(level, { q, r }) {
  const x = q + level.size
  return [x, r + level.size + (level.hex ? Math.floor(x / 2) - Math.floor(level.size / 2) : 0)]
}
export function inside({ q, r }, level) {
  if (level.width) return toXY(level, { q, r }).every((v) => v >= 0 && v < level.width)
  return Math.max(Math.abs(q), Math.abs(r), level.hex ? Math.abs(q + r) : 0) <= level.size
}
export const holeKey = (p) => p.q + ',' + p.r
export const directions = (l) => (l.hex ? HEX : SQUARE)
// Pitch forward around the edge of a hole or an outside rim. The heading
// reverses in board coordinates, but the player is still moving straight.
function crossFace(tile, dir, count) {
  return { ...tile, s: -tile.s, dir: wrap(dir + count / 2, count) }
}
export function moved(p, dir, level, holes) {
  const dirs = directions(level)
  const [dq, dr] = dirs[dir]
  const tile = { q: p.q + dq, r: p.r + dr, s: p.s, dir }
  if (level.topology === 'infinite') {
    const [x, y] = toXY(level, tile)
    const col = wrap(x, level.width),
      row = wrap(y, level.width)
    Object.assign(tile, fromXY(level, col, row, p.s < 0), {
      dx: (p.dx || 0) + (x - col) * (level.hex ? Math.sqrt(0.75) : 1),
      dz: (p.dz || 0) + y - row,
    })
  }
  if (inside(tile, level)) {
    if (holes.has(holeKey(tile))) return crossFace(tile, dir, dirs.length)
    return tile
  }
  if (!level.dual) return null
  return crossFace(p, dir, dirs.length)
}
