import level1 from './campaign/01-initial.json' with { type: 'json' }
import level2 from './campaign/02-first-steps.json' with { type: 'json' }
import level3 from './campaign/03-triple-path.json' with { type: 'json' }
import level4 from './campaign/04-branches.json' with { type: 'json' }
import level5 from './campaign/05-paired.json' with { type: 'json' }
import level6 from './campaign/06-snaking.json' with { type: 'json' }
import level7 from './campaign/07-pickup-path.json' with { type: 'json' }
import level8 from './campaign/08-straight-lines.json' with { type: 'json' }
import level9 from './campaign/09-hex-run.json' with { type: 'json' }
import level10 from './campaign/10-framed.json' with { type: 'json' }
import level11 from './campaign/11-paperclip.json' with { type: 'json' }
import level12 from './campaign/12-double-diamond.json' with { type: 'json' }
import { describe } from './format.js'

// This order also identifies the existing score slots.
export const maps = [
  level1,
  level2,
  level3,
  level4,
  level5,
  level6,
  level7,
  level8,
  level9,
  level10,
  level11,
  level12,
]
export const presetFiles = [
  '01-initial.json',
  '02-first-steps.json',
  '03-triple-path.json',
  '04-branches.json',
  '05-paired.json',
  '06-snaking.json',
  '07-pickup-path.json',
  '08-straight-lines.json',
  '09-hex-run.json',
  '10-framed.json',
  '11-paperclip.json',
  '12-double-diamond.json',
]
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
