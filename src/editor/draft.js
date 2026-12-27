import { at, put, cells, tiles, validate } from '../maps/format.js'

export function find(map, code) {
  for (const { q, r } of cells(map))
    for (let f = 0; f < map.faces.length; f++) if (at(map, f, q, r) === code) return { f, q, r }
}

export function isTail(map, f, q, r) {
  return f === 0 && [1, 2].some((d) => at(map, f, q, r - d) === 'S')
}

// A stroke is one undo entry, even when it changes both faces. Rows are
// immutable strings, so snapshots need only copy the arrays of references.
const snapshot = (map) => map.faces.map((rows) => rows.slice())
export class Draft {
  constructor(map) {
    this.map = structuredClone(validate(map))
    this.undo = []
    this.redo = []
  }
  begin() {
    this.before = snapshot(this.map)
  }
  commit() {
    if (!this.before) return
    if (this.before.some((rows, f) => rows.some((row, i) => this.map.faces[f][i] !== row))) {
      this.undo.push(this.before)
      if (this.undo.length > 80) this.undo.shift()
      this.redo.length = 0
    }
    this.before = null
  }
  history(direction) {
    this.commit()
    const source = this[direction]
    if (!source.length) return
    this[direction === 'undo' ? 'redo' : 'undo'].push(snapshot(this.map))
    this.map.faces = source.pop()
  }
  paint(f, q, r, code) {
    const map = this.map
    const current = at(map, f, q, r)
    if (!current || current === code || !Object.hasOwn(tiles, code)) return
    if (code === 'S') {
      if (f) return 'Move the start on the top face.'
      if (![0, 1, 2].every((d) => ['.', 'S'].includes(at(map, 0, q, r + d))))
        return 'The start needs three clear tiles in a column.'
      const old = find(map, 'S')
      put(map, 0, old.q, old.r, '.')
    } else if (current === 'S' || isTail(map, f, q, r)) {
      return 'Move the start to free the snake’s tiles.'
    }
    if (code === 'O') {
      if (!map.faces[1]) return 'This course has a single face.'
      if (at(map, 1 - f, q, r) !== '.' || isTail(map, 1 - f, q, r))
        return 'Clear this tile on the other face first.'
      put(map, 1 - f, q, r, 'O')
    } else if (current === 'O') {
      if (code !== '.') return 'Erase the hole first.'
      put(map, 1 - f, q, r, '.')
    }
    if (code === 'L') {
      const old = find(map, 'L')
      if (old) put(map, old.f, old.q, old.r, '.')
    }
    if ((code === '*' && current === '>') || (code === '>' && current === '*')) code = '+'
    put(map, f, q, r, code)
  }
}
