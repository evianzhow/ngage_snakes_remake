import campaign from './campaign.json' with { type: 'json' }
import { describe } from './format.js'

export const maps = campaign
export const levels = maps.map(describe)
