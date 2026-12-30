// Route planner for regression tests. Search open tiles, then steer a real
// Run at cruising speed. No teleportation, clock changes or free reversals.
import { Run } from '../src/game.js'
import { key, moved, wrap } from '../src/maps/grid.js'

function plan(g, letters) {
  const state = g.evolution
  const targets = new Map()
  for (const { keys } of state.active) {
    targets.set(keys[0], keys.slice(1))
    targets.set(keys.at(-1), keys.slice(0, -1).reverse())
  }
  if (!targets.size) for (const k of g.gems) targets.set(k, [])
  if (letters && g.letter && !g.gotPiece) {
    targets.clear()
    targets.set(key(g.letter), [])
  }
  const occupied = new Map(g.body.map((p, i) => [key(p), g.length - i]))
  const todo = [{ p: g.body[0], dirs: [], trail: [] }],
    seen = new Set()
  const options = g.dirs === 4 ? [0, 1, -1] : [0, 1, -1, 2, -2]
  const step = (p, dir) => moved(p, dir, g.level, g.holes)
  for (let i = 0; i < todo.length; i++) {
    const { p, dirs, trail } = todo[i]
    for (const turn of options) {
      const dir = wrap(p.dir + turn, g.dirs)
      let next = step(p, dir)
      const k = key(next),
        id = k + ',' + dir
      if (seen.has(id) || g.blocks.has(k) || occupied.get(k) > dirs.length + 1 || trail.includes(k))
        continue
      // A covered ordered site is not collectible yet. Coast until the tail clears.
      if (!targets.size) return [dir]
      seen.add(id)
      const path = dirs.concat(dir)
      const recent = trail.concat(k).slice(1 - g.length)
      todo.push({ p: next, dirs: path, trail: recent })
      if (!targets.has(k)) continue
      const result = path.slice()
      let ok = true
      for (const tile of targets.get(k)) {
        const d = options
          .map((t) => wrap(next.dir + t, g.dirs))
          .find((d) => key(step(next, d)) === tile)
        if (d === undefined || recent.includes(tile) || occupied.get(tile) > result.length + 1) {
          ok = false
          break
        }
        result.push(d)
        next = step(next, d)
      }
      if (ok) return result
    }
  }
  throw Error('No open approach at ' + key(g.body[0]) + ' in ' + g.level.name)
}
export function solve(index, letters = false, collected = 0) {
  const g = new Run(index, () => {}, collected)
  g.update(g.countdown)
  const dirs = []
  for (let i = 0; !g.ended && i < 100; i++) {
    const steps = plan(g, letters)
    for (const dir of steps) {
      let turn = wrap(dir - g.dir, g.dirs)
      if (turn > g.dirs / 2) turn -= g.dirs
      if (turn) g.steer(turn)
      if (g.dir !== dir) throw Error('Illegal turn in ' + g.level.name)
      const head = g.body[0]
      while (!g.ended && head === g.body[0]) g.update(1 / 60)
      dirs.push(dir)
      if (g.ended) break
    }
  }
  return { g, dirs }
}
