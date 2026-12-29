// node scripts/import-atlas.mjs path/to/atlas/dynamic/model.json
import { readFileSync, writeFileSync } from 'node:fs'
import { validate } from '../src/maps/format.js'
const { levels } = JSON.parse(readFileSync(process.argv[2], 'utf8'))
// Calibration, not fields in the tracking export. See docs/solo.md.
const times = [60, 50, 70, 70, 50, 100, 60, 70, 80, 90, 100, 130]
const speeds = [2.51, 2.94, 3.33, 3.75, 4.12, 4.12, 3.31, 3.73, 5.52, 5.47, 5.47, 5.48]
const targets = [16, 19, 54, 52, 75, 112, 36, 53, 119, 71, 69, 78]
const hints = [
  'Take the silver star. Follow the green Energy-Ups.',
  'Collect seven greens, then ride the blue path.',
  'Seven greens reveal the first of three bends.',
  'Take one green to open several branches.',
  'Start at the central green. Follow either side.',
  'Two paths are already lit. Look for six letters.',
  'Turn in 60° steps. Seven greens reveal a diagonal.',
  'Follow both chains of short straights.',
  'Ride the circuit again when it lights up.',
  'Find a green to open the frame.',
  'Follow the bends through the slow corridor.',
  'Take a green and follow the two diamonds.',
]
const maps = levels.map(({ id, name, period: size, hex, cells, routes, energy, cycle }, i) => {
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
      version: 2,
      name,
      hint: hints[i],
      grid: hex ? 'hex' : 'square',
      size,
      topology: 'infinite',
      time: times[i],
      speed: speeds[i],
      faces: [top.map((row) => row.join('')), Array(size).fill('.'.repeat(size))],
      colors: colors.join(''),
      sites,
      paths,
      rules: {
        serial: [1, 2, 3, 7].includes(id) ? Math.min(id === 1 ? 8 : 7, sites.length) : 0,
        respawn: 10,
        cycle: !!cycle,
        target: targets[i],
        finish: id === 7 ? 21 : id === 2 ? 4 : 3,
        word: id === 6 ? 'SNAKES' : 'NGAGE',
      },
    },
    true,
  )
})
if (maps.length !== 12) throw Error('Expected 12 levels')
writeFileSync(
  new URL('../src/maps/campaign.json', import.meta.url),
  '[\n' + maps.map((m) => JSON.stringify(m)).join(',\n') + '\n]\n',
)
