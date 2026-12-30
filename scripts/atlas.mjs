import { solve } from '../scripts/routes.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { Run } from '../src/game.js'
import { levels } from '../src/maps/campaign.js'
import { point, key, moved } from '../src/maps/grid.js'
import { cells as tiles } from '../src/maps/format.js'
const coords = (p, l) => [...point(p, l.hex).map((x) => +x.toFixed(3)), p.s]
const data = levels.map((l, i) => {
  const g = new Run(i),
    cells = []
  const sites = new Set(g.evolution.sites)
  const lanes = new Set(g.paths.flatMap((p) => p.keys))
  for (const p of tiles(g.map)) {
    const k = key(p)
    const type = g.hard.has(k)
      ? 'wall'
      : g.blocks.has(k)
        ? 'soft'
        : sites.has(k)
          ? 'site'
          : lanes.has(k)
            ? 'path'
            : g.pads.has(k)
              ? 'pad'
              : g.slow.has(k)
                ? 'slow'
                : g.letters.some((t) => key(t) === k)
                  ? 'token'
                  : ''
    cells.push([...coords(p, l), type])
  }
  let position = g.start
  const path = [coords(position, l)]
  for (const dir of solve(i).dirs) {
    position = moved(position, dir, l, g.holes)
    path.push(coords(position, l))
  }
  return {
    name: l.name,
    dual: l.dual,
    hex: l.hex,
    time: l.time,
    target: g.total,
    sites: sites.size,
    paths: g.paths.length,
    walls: g.blocks.size,
    letter: 'L',
    hint: l.hint,
    width: l.width,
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
