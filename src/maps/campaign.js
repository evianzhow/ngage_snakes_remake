import campaign from './campaign.json' with { type: 'json' }
import { describe } from './format.js'

export const maps = campaign
export const levels = maps.map(describe)

// The recording shows a square bonus interlude, without a resolved layout.
// Reuse the first measured field as a timed pickup challenge.
export const bonusRound = {
  ...maps[0],
  name: 'Bonus',
  time: 35,
  hint: 'Take eight greens for an extra life.',
  faces: maps[0].faces.map((rows) => rows.map((row) => row.replace(/[AL]/g, '.'))),
  rules: { ...maps[0].rules, target: 8 },
}
