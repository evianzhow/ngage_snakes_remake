import { at, put, cells, tiles, validate, geometry, adjacent } from '../maps/format.js'

import { toXY } from '../maps/grid.js'
export function find(map, code) {
  for (const { q, r } of cells(map))
    for (let f = 0; f < map.faces.length; f++) if (at(map, f, q, r) === code) return { f, q, r }
}

export function isTail(map, f, q, r) {
  return f === 0 && [1, 2].some((d) => at(map, f, q, r - d) === 'S')
}

// A stroke may change both faces, a path and its unlock conditions.
const snapshot = (map) => structuredClone(map)
export class Draft {
  constructor(map) {
    this.map = structuredClone(validate(map))
    this.tint = '#004433'
    this.pathIndex = 0
    this.siteIndex = 0
    this.undo = []
    this.redo = []
  }
  begin() {
    this.before = snapshot(this.map)
  }
  commit() {
    if (!this.before) return
    if (JSON.stringify(this.before) !== JSON.stringify(this.map)) {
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
    const { name, time } = this.map
    delete this.map.colors
    delete this.map.hint
    Object.assign(this.map, source.pop(), { name, time })
  }
  paint(f, q, r, code) {
    const map = this.map
    const current = at(map, f, q, r)
    if (!current) return
    if (map.version === 2) {
      const level = geometry(map)
      const [x, y] = toXY(level, { q, r })
      if (code === 'tint') {
        if (f) return 'The sampled palette is on the top face.'
        const i = (y * map.size + x) * 3
        const color = this.tint
          .slice(1)
          .match(/../g)
          .map((c) => Math.round(parseInt(c, 16) / 17).toString(16))
          .join('')
        const colors = map.colors || '036'.repeat(map.size * map.size)
        map.colors = colors.slice(0, i) + color + colors.slice(i + 3)
        return
      }
      const matches = (p) => p[0] === x && p[1] === y
      const site = map.sites.findIndex((p) => matches(p) && p[2] === f)
      const occupied = (face) => map.paths.some((p) => p.face === face && p.cells.some(matches))
      if (code === '*' || code === 'path') {
        if ('#xO'.includes(current)) return 'Clear the obstacle first.'
        if (code === '*') {
          if (site < 0) map.sites.push([x, y, f])
          this.siteIndex = site < 0 ? map.sites.length - 1 : site
          return
        }
        const path = map.paths[this.pathIndex]
        if (!path) return 'Add a path in Course rules first.'
        if (path.face !== f) return 'Switch to the selected path’s face.'
        const index = path.cells.findIndex(matches)
        if (index >= 0) path.cells.splice(index + 1)
        else if (!path.cells.length || adjacent(level, path.cells.at(-1), [x, y]))
          path.cells.push([x, y])
        else return 'Choose a neighbor of the last path tile.'
        return
      }
      if (code === '.' && site >= 0) {
        map.sites.splice(site, 1)
        map.rules.serial = Math.min(map.sites.length, map.rules.serial)
        return
      }
      if ('#xO'.includes(code) && (site >= 0 || occupied(f))) return 'Move the site or path first.'
      if (code === 'O' && (occupied(1 - f) || map.sites.some((p) => matches(p) && p[2] !== f)))
        return 'Clear both faces first.'
      if (
        code === 'L' &&
        map.rules.word === 'SNAKES' &&
        current !== 'L' &&
        map.faces.flat().join('').split('L').length > 6
      )
        return 'Six letters already placed.'
      if (isTail(map, f, q, r) && ['>', '<', '.'].includes(code)) {
        put(map, f, q, r, code)
        return
      }
    }
    if (current === code || !Object.hasOwn(tiles, code)) return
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
    if (code === 'L' && map.rules?.word !== 'SNAKES') {
      const old = find(map, 'L')
      if (old) put(map, old.f, old.q, old.r, '.')
    }
    if ((code === '*' && current === '>') || (code === '>' && current === '*')) code = '+'
    put(map, f, q, r, code)
  }
}
