import { routes } from '../scripts/routes.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { Run } from '../src/game.js'
import { levels } from '../src/maps/campaign.js'
import { point, key, inside, holeKey, same, moved } from '../src/maps/grid.js'
const coords = (p, l) => [...point(p, l.hex).map((x) => +x.toFixed(3)), p.s]
const data = levels.map((l, i) => {
  const g = new Run(i),
    cells = []
  for (const s of l.dual ? [1, -1] : [1])
    for (let q = -l.size; q <= l.size; q++)
      for (let r = -l.size; r <= l.size; r++) {
        const p = { q, r, s },
          k = key(p)
        if (!inside(p, l)) continue
        const type = g.holes.has(holeKey(p))
          ? 'hole'
          : same(p, g.letter)
            ? 'token'
            : g.hard.has(k)
              ? 'wall'
              : g.blocks.has(k)
                ? 'soft'
                : g.pads.has(k)
                  ? 'pad'
                  : ''
        cells.push([...coords(p, l), type])
      }
  let position = g.start
  const path = [coords(position, l)]
  for (const [dir, steps] of routes[i])
    for (let j = 0; j < steps; j++) {
      position = moved(position, dir, l, g.holes)
      path.push(coords(position, l))
    }
  const hints = [
    'Turn off the first straight to find N.',
    'The far side begins after the first corner.',
    'The middle sector reverses steering relative to the map.',
    'Watch for acceleration before a turn.',
    'The first crossing goes around the rim.',
    'A 120° input saves a tile on the tight bends.',
    'Use the same coordinates to track the reverse face.',
    'Two rim crossings interrupt the sequence of interior holes.',
  ]
  return {
    name: l.name,
    dual: l.dual,
    hex: l.hex,
    count: g.holes.size,
    walls: g.blocks.size,
    letter: i < 5 ? g.piece : '?',
    hint: hints[i],
    cells,
    path,
  }
})
const html = readFileSync('notes/field-study.html', 'utf8').replace(
  '/*COURSES*/[]',
  JSON.stringify(data),
)
writeFileSync('Field-study.html', html)
writeFileSync('dist/field-study.html', html)
