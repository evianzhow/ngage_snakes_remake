import { key, holeKey, same, moved, wrap } from './maps/grid.js'
import { maps, bonusRound } from './maps/campaign.js'
import { decode } from './maps/format.js'

import { Evolution } from './evolution.js'
import { deflect } from './deflection.js'

export const word = 'NGAGE'
export const fullSet = (1 << word.length) - 1

export class Run {
  constructor(source, notify = () => {}, collected = 0, lives = 3) {
    this.custom = typeof source !== 'number'
    this.index = this.custom ? -1 : source
    this.bonusRound = source === maps.length
    this.map = this.custom ? source : this.bonusRound ? bonusRound : maps[source]
    this.notify = notify
    Object.assign(this, decode(this.map))
    this.dirs = this.level.hex ? 6 : 4
    this.lives = lives
    this.reset()
    this.evolution = this.map.version === 2 ? new Evolution(this) : null
    this.total = this.evolution?.rules.target ?? this.gems.size
    this.bonus = 0
    this.points = 0
    this.tallyTime = 0
    this.bonusLetters = 0
    this.shields = 3
    this.score = 0
    this.time = this.level.time
    this.streak = 0
    this.collected = this.custom ? 0 : collected & fullSet
    // A repeated stage cannot supply multiple letters in the same word.
    const chapterSlot = this.custom ? 0 : source % 6
    if (!this.custom && !this.bonusRound && chapterSlot === 0) this.collected = 0
    const sequence = this.map.rules?.word ?? word
    this.slot = this.letter ? (sequence === word ? chapterSlot % word.length : 0) : -1
    this.piece = sequence[this.slot]
    this.gotPiece = false
    this.entryLives = lives
    this.ended = false
    this.countdown = 2.5
  }
  award(n) {
    this.score += n
    this.points += n
    this.tallyTime = 0.6
    this.notify('award', n)
  }
  get multi() {
    if (this.evolution) return this.evolution.multiplier
    return Math.min(5, 1 + Math.floor(this.streak / 5)) * (this.collected === fullSet ? 2 : 1)
  }
  get progressUnits() {
    if (this.evolution) return Math.min(this.total, this.evolution.units)
    return Math.min(this.total, this.total - this.gems.size + (this.gotPiece ? 5 : 0))
  }
  get dropping() {
    return (
      this.flipping &&
      this.holes.has(holeKey(this.next)) &&
      holeKey(this.next) !== holeKey(this.body[0])
    )
  }
  reset() {
    this.body = Array.from({ length: 3 }, (_, i) => ({
      ...this.start,
      r: this.start.r + i,
    }))
    this.dir = 0
    this.queue = []
    this.progress = 0
    this.boost = 0
    this.velocity = 1
    this.recovery = 0
    this.contact = null
    this.length = 4
    this.oldTail = null
    this.next = moved(this.body[0], 0, this.level, this.holes)
  }
  steer(turn) {
    if (this.countdown > 0 || this.ended || this.queue.length >= 2) return
    if (this.dirs === 4) turn = Math.sign(turn)
    if ((!this.next || this.progress < 0.29) && !this.turning && !this.flipping) {
      this.turn(turn)
    } else this.queue.push(turn)
  }
  turn(turn) {
    const p = this.body[0]
    this.dir = wrap(this.dir + turn * p.s, this.dirs)
    this.next = moved(p, this.dir, this.level, this.holes)
    this.turning = true
  }
  get flipping() {
    return this.next && this.next.s !== this.body[0].s
  }
  end(result, cause = result) {
    if (this.ended) return
    this.cause = cause
    if (this.bonusRound && result === 'won') this.lives++
    if (this.evolution && !this.bonusRound && result !== 'won')
      this.lives = Math.max(0, this.lives - 1)
    this.ended = result
    this.notify(result)
  }
  // The nose reaches the object before the center enters its cell. Wait until
  // the turn window closes, or until we emerge on the far side of a crossing.
  contactAhead() {
    const tile = this.next
    if (!tile || this.contact) return
    const k = key(tile)
    const marker = this.lanes.has(k)
    const kind = this.blocks.has(k)
      ? this.hard.has(k)
        ? 'solid'
        : 'block'
      : this.gems.has(k)
        ? 'gem'
        : this.letter && !this.gotPiece && same(tile, this.letter)
          ? 'piece'
          : marker
            ? 'marker'
            : null
    if (!kind) return
    this.contact = { kind, k, tile, marker, velocity: this.velocity }
    this.notify('impact', this.contact)
  }
  step() {
    if (this.ended) return
    this.contactAhead()
    this.contact = null
    const tile = this.next
    const hitTail = tile && this.body.slice(1, this.length - 1).some((p) => same(p, tile))
    this.turning = false
    if (this.evolution) {
      if (!tile || hitTail) {
        this.progress = 1
        return this.end('lost', hitTail ? 'tail' : 'wall')
      }
      if (this.hard.has(key(tile))) {
        this.evolution.damage(true)
        if (this.ended) {
          this.progress = 0.28
          return
        }
        return deflect(this, tile)
      }
    }
    if (!tile || hitTail || this.hard.has(key(tile))) {
      this.streak = 0
      if (!--this.shields) return this.end('lost')
      this.reset()
      this.countdown = 1.65
      this.notify(hitTail ? 'tail' : tile ? 'solid' : 'wall')
      return
    }
    if (this.flipping) this.notify('flip')
    this.body.unshift(tile)
    this.dir = tile.dir
    const k = key(tile)
    if (this.evolution) {
      if (this.blocks.delete(k)) this.evolution.damage(false)
      if (this.ended) return
      if (this.letter && !this.gotPiece && same(tile, this.letter)) {
        this.award(500)
        if (this.map.rules.word === 'SNAKES') {
          this.bonusLetters++
          this.gotPiece = this.bonusLetters === this.letters.length
          if (!this.gotPiece) {
            this.letter = this.letters[this.letters.length - 1 - this.bonusLetters]
            this.piece = this.map.rules.word[this.bonusLetters]
          }
        } else {
          this.gotPiece = true
          this.collected = (this.collected & ((1 << this.slot) - 1)) | (1 << this.slot)
          if (this.collected === fullSet) {
            this.lives++
            this.collected = 0
          }
        }
        this.notify('piece')
      }
      this.evolution.visit(k, tile)
    } else {
      if (this.blocks.delete(k)) {
        if (!--this.shields) return this.end('lost')
        this.notify('damage')
      }
      if (this.pads.has(k)) {
        this.boost = 1.55
        this.notify('boost')
      }
      if (this.letter && !this.gotPiece && same(tile, this.letter)) {
        this.gotPiece = true
        this.collected |= 1 << this.slot
        this.score += 500
        this.notify('piece')
      }
      if (this.gems.delete(k)) {
        this.streak++
        this.score += 100 * this.multi
        if (!(this.streak % 3)) this.length++
        this.notify('gem', k)
      } else if (!this.holes.has(holeKey(tile))) {
        this.streak = 0
      }
    }
    this.oldTail = this.body.length > this.length ? this.body.pop() : null
    this.evolution?.refreshSites()
    if (this.progressUnits === this.total) {
      this.bonus = Math.ceil(this.time) * 10 + (this.evolution ? 0 : this.shields * 250)
      this.score += this.bonus
      return this.end('won')
    }
    this.next = moved(tile, this.dir, this.level, this.holes)
    if (this.queue.length) this.turn(this.queue.shift())
  }
  // Solve linear drag against the requested cruising speed. Integrating
  // distance as well as velocity makes a tap consistent across refresh rates.
  travel(dt, throttle, pad) {
    const target = throttle * (pad ? 1.42 : 1)
    const tau = throttle < 1 ? 0.16 : pad ? 0.14 : throttle > 1 ? 0.28 : 0.52
    const dv = (target - this.velocity) * -Math.expm1(-dt / tau)
    this.velocity += dv
    return (target * dt - tau * dv) * this.level.speed
  }
  update(dt, throttle = 1) {
    if (this.ended) return
    if (this.countdown > 0) {
      this.countdown = Math.max(0, this.countdown - dt)
      return
    }
    if (this.points) {
      this.tallyTime = Math.max(0, this.tallyTime - dt)
      this.points = Math.round((this.points * this.tallyTime) / (this.tallyTime + dt))
    }
    this.time = Math.max(0, this.time - dt)
    if (!this.time) return this.end('timeout')
    if (this.evolution) {
      if (this.recovery > 0) {
        // Keep steering responsive while boost and speed pads yield to the bounce.
        this.recovery = Math.max(0, this.recovery - dt)
        throttle = this.evolution.tick(dt, Math.min(throttle, 1, 1.6 / this.level.speed))
      } else {
        throttle = this.evolution.tick(dt, throttle)
        const k = key(this.body[0])
        if (this.slow.has(k)) throttle *= 0.5
        if (this.pads.has(k)) throttle = Math.max(throttle, 8.59 / this.level.speed)
      }
    }
    const boosted = Math.min(dt, this.boost)
    this.boost -= boosted
    let distance = boosted ? this.travel(boosted, throttle, true) : 0
    if (dt > boosted) distance += this.travel(dt - boosted, throttle, false)
    this.progress += this.flipping ? dt / 0.92 : distance
    while (this.progress >= 1 && !this.ended) {
      this.progress--
      this.step()
    }
    if (!this.ended && this.progress >= (this.flipping ? 0.87 : 0.3)) this.contactAhead()
  }
}
