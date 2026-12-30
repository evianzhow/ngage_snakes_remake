import { moved, same, key, wrap } from './maps/grid.js'

// The lap owns only the pose. The completed run and its rewards stay frozen.
export function victoryLap(run, random = Math.random) {
  const pose = Object.create(run)
  pose.body = run.body.slice()
  pose.velocity = 1
  pose.progress = 0
  function choose() {
    const { body, level, blocks, dirs, holes } = pose
    const sign = random() < 0.5 ? 1 : -1
    const turns = [sign, -sign]
    if (dirs === 6) turns.push(2 * sign, -2 * sign)
    if (random() < 0.72) turns.unshift(0)
    else turns.push(0)
    for (const delta of turns) {
      const dir = wrap(pose.dir + delta, dirs)
      const tile = moved(body[0], dir, level, holes)
      if (!tile || blocks.has(key(tile)) || body.slice(0, -1).some(p => same(p, tile))) continue
      pose.dir = dir
      pose.next = tile
      return
    }
    // A boxed-in snake can retrace its steps tail first.
    pose.next = null
  }
  choose()
  return {
    pose,
    advance(dt) {
      pose.progress += dt * (pose.flipping ? 1 / 0.92 : 2.05)
      while (pose.progress >= 1) {
        pose.progress--
        if (pose.next) {
          pose.body.unshift(pose.next)
          pose.oldTail = pose.body.pop()
          pose.dir = pose.next.dir
        } else {
          pose.body.reverse()
          pose.oldTail = null
          pose.dir = wrap(pose.body[0].dir + pose.dirs / 2, pose.dirs)
        }
        choose()
      }
    },
  }
}

// Retain the shape of the travelled curve, including turns and face crossings.
export function retract(nodes, fraction) {
  const end = nodes.at(-1).distance
  const limit = end - Math.max(0, end - 1) * fraction
  const i = nodes.findIndex(node => node.distance > limit)
  if (i < 1) return
  const a = nodes[i - 1], b = nodes[i]
  const f = (limit - a.distance) / (b.distance - a.distance)
  nodes.length = i
  if (f > 0) nodes.push({
    p: a.p.clone().lerp(b.p, f),
    up: a.up.clone().lerp(b.up, f).normalize(),
    distance: limit,
  })
}
