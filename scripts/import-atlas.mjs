// node scripts/import-atlas.mjs path/to/atlas/dynamic/model.json
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { validate } from '../src/maps/format.js'
import { maps as presets, presetFiles } from '../src/maps/campaign.js'
import { serialize } from '../src/maps/library.js'

const { levels } = JSON.parse(readFileSync(process.argv[2], 'utf8'))
// The atlas proposes geometry. Gameplay tuning belongs to each preset.
const maps = levels.map(({ id, period: size, hex, cells, routes, energy }, i) => {
  if (id !== i + 1) throw Error('Expected atlas levels in campaign order')
  const preset = presets[i]
  const top = Array.from({ length: size }, () => Array(size).fill('.'))
  const colors = Array(size * size)
  for (const { x, y, wall, speed, color } of cells) {
    top[y][x] = { S: '#', B: 'x' }[wall] || { '+': '>', '-': '<' }[speed] || '.'
    colors[y * size + x] = color
      .slice(1)
      .match(/../g)
      .map((c) => Math.round(parseInt(c, 16) / 17).toString(16))
      .join('')
  }
  top[0][0] = 'S'
  const sites = energy.sites.map(({ x, y }) => [x, y, 0])
  const paths = routes.map(({ id, requires, cells }) => ({ id, requires, cells, face: 0 }))
  // Unlocated bonuses are editable hypotheses. Prefer open cells close to
  // tracked routes and never overwrite a site, wall, path or speed zone.
  const occupied = new Set([
    ...sites.map(([x, y]) => [x, y].join()),
    ...paths.flatMap((p) => p.cells.map(String)),
  ])
  const place = (code, x, y) => {
    const candidates = cells.filter(
      (c) => top[c.y][c.x] === '.' && !occupied.has([c.x, c.y].join()) && (c.x || c.y > 2),
    )
    const dist = (c) => Math.hypot(c.x - x, c.y - y)
    const p = candidates.sort((a, b) => dist(a) - dist(b))[0]
    top[p.y][p.x] = code
  }
  if (id === 1) place('A', 0, size - 2)
  if (id === 6) for (const path of paths.slice(0, 6)) place('L', ...path.cells[0])
  else if (id === 1) place('L', 3, size - 3)
  else if (id < 12) place('L', ...sites.at(-1))
  if (id > 1) place('B', ...sites[0])
  return validate(
    {
      ...preset,
      grid: hex ? 'hex' : 'square',
      size,
      faces: [top.map((row) => row.join('')), Array(size).fill('.'.repeat(size))],
      colors: colors.join(''),
      sites,
      paths,
    },
    true,
  )
})
if (maps.length !== presets.length) throw Error('Expected 12 levels')
// Keep contributor edits intact. Compare and copy only the levels being revised.
const output = new URL('../.work/atlas-campaign/', import.meta.url)
mkdirSync(output, { recursive: true })
maps.forEach((map, i) => writeFileSync(new URL(presetFiles[i], output), serialize(map) + '\n'))
console.log('Wrote', maps.length, 'candidate levels to .work/atlas-campaign/')
