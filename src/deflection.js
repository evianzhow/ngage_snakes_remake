import { key, moved, same, wrap } from './maps/grid.js'

// Count a straight run on this face. A full torus row can have no gap at all.
function span(g, origin, dir, accepts) {
  let p = origin
  let count = 0
  for (;;) {
    p = moved(p, dir, g.level, g.holes)
    if (!p || p.s !== origin.s || same(p, origin) || !accepts(key(p))) return count
    count++
  }
}

function bestExit(g, heading, wall) {
  const head = g.body[0]
  const occupied = new Set(g.body.map(key))
  const clear = (k) => !occupied.has(k) && !g.blocks.has(k) && !g.hard.has(k)
  const turns = g.dirs === 4 ? [1, -1] : [1, -1, 2, -2]
  if (!wall) turns.unshift(0)
  const exits = []
  for (const turn of turns) {
    const dir = wrap(heading + turn * head.s, g.dirs)
    const tile = moved(head, dir, g.level, g.holes)
    if (!tile || !clear(key(tile))) continue
    // A face change is a legal escape, but don't count unseen tiles beyond it.
    const room = Math.max(1, span(g, head, dir, clear))
    // At a perpendicular impact, equal lanes favor the nearer end of the
    // contiguous wall. An isolated cube gives no left/right preference.
    const along = wall ? span(g, wall, dir, (k) => g.hard.has(k)) : 0
    exits.push({ dir, tile, room, along })
  }
  return exits.sort((a, b) => b.room - a.room || a.along - b.along)[0]
}

export function deflect(g, wall) {
  let exit = bestExit(g, g.dir, wall)
  if (!exit) {
    // In a one-cell corridor the neck blocks a normal U-turn. Swap ends
    // instead, then find the outward heading even if the tail was turning.
    g.body.reverse()
    const [head, neck] = g.body
    const inward = Array.from({ length: g.dirs }, (_, d) => d).find((d) => {
      const next = moved(head, d, g.level, g.holes)
      return next && same(next, neck)
    })
    const outward = wrap((inward ?? head.dir) + g.dirs / 2, g.dirs)
    exit = bestExit(g, outward, null)
    // A sealed pocket may have only walls ahead. Let the next impact resolve
    // normally, without steering through the body or charging two hits now.
    if (!exit) {
      for (let i = 0; i < g.dirs; i++) {
        const dir = wrap(outward + i, g.dirs)
        const tile = moved(head, dir, g.level, g.holes)
        if (!tile || g.body.some((part) => same(part, tile))) continue
        exit = { dir, tile }
        break
      }
      if (!exit) {
        // If the tail is completely enclosed by coils, keep the original
        // head and allow a recovery interval before the next wall hit.
        g.body.reverse()
        exit = { dir: g.dir, tile: wall }
      }
    }
  }
  g.queue.length = 0
  g.dir = exit.dir
  g.next = exit.tile
  g.turning = true
  g.progress = 0
  g.velocity = Math.min(1, 1.6 / g.level.speed)
  g.recovery = 0.45
}
