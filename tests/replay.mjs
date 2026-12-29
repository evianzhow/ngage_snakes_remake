import assert from 'node:assert/strict'
import { solve } from '../scripts/routes.js'
import { Run } from '../src/game.js'
import { wrap } from '../src/maps/grid.js'

// A separate simulation decides when to send each user input. The browser
// receives only key presses or touches and an animation clock.
export async function replay(index, turn, tick, read) {
  const { dirs } = solve(index)
  const game = new Run(index)
  game.update(game.countdown)
  const ms = Math.floor(280 / game.level.speed)
  let frames = 0
  for (const dir of dirs) {
    let delta = wrap(dir - game.dir, game.dirs)
    if (delta > game.dirs / 2) delta -= game.dirs
    if (delta) {
      if (frames) await tick(frames, ms)
      frames = 0
      await turn(delta)
      game.steer(delta)
    }
    const head = game.body[0]
    while (!game.ended && game.body[0] === head) {
      game.update(ms / 1000)
      frames++
    }
  }
  await tick(frames, ms)
  assert.equal(game.ended, 'won')
  assert.equal(await read('#score'), String(game.score).padStart(6, '0'))
  assert.equal(await read('h2'), 'Level Complete')
  console.log(game.level.name, 'cleared', game.score)
}
