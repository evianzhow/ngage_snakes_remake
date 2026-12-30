import { validate } from './format.js'

const prefix = 'snake3d:map:'
const newId = () => Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
export function serialize(map) {
  const { version, name, grid, size, speed, time, faces } = validate(map)
  if (version === 2) {
    const { topology, colors, sites, paths, rules, hint } = map
    const { serial, respawn, cycle, target, finish, word } = rules
    const json = JSON.stringify(
      {
        version,
        name,
        grid,
        size,
        speed,
        time,
        faces,
        topology,
        colors,
        sites,
        paths: paths.map(({ id, face, requires, cells }) => ({ id, face, requires, cells })),
        rules: { serial, respawn, cycle, target, finish, word },
        hint: typeof hint === 'string' ? hint.slice(0, 160) : undefined,
      },
      null,
      2,
    )
    // Keep each [x, y] or [x, y, face] on one line for reviewable map diffs.
    return json.replace(
      /\[\n\s*(\d+),\n\s*(\d+)(?:,\n\s*(\d+))?\n\s*\]/g,
      (_, x, y, face) => (face === undefined ? `[${x}, ${y}]` : `[${x}, ${y}, ${face}]`),
    )
  }
  return JSON.stringify({ version, name, grid, size, speed, time, faces }, null, 2)
}
export function parse(text) {
  let map
  try {
    map = JSON.parse(text)
  } catch {
    throw Error('Choose a valid JSON map file.')
  }
  return JSON.parse(serialize(map))
}

// Store each map independently. A damaged entry never hides the other maps.
export function library(storage) {
  return {
    list() {
      const items = []
      let invalid = 0
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i)
        if (!key?.startsWith(prefix)) continue
        try {
          items.push({ id: key.slice(prefix.length), map: parse(storage.getItem(key)) })
        } catch {
          invalid++
        }
      }
      items.sort((a, b) => a.map.name.localeCompare(b.map.name))
      return { items, invalid }
    },
    save(map, id = newId()) {
      const text = serialize(map)
      try {
        storage.setItem(prefix + id, text)
      } catch {
        throw Error('Browser storage is full or unavailable. Export your map instead.')
      }
      return id
    },
    remove(id) {
      storage.removeItem(prefix + id)
    },
  }
}
