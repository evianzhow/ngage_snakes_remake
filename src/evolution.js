import { key, point } from './maps/grid.js'
// Mutable rules for one player. Map geometry and the source atlas stay immutable.
export class Evolution {
  constructor(run) {
    this.run = run
    this.rules = run.map.rules
    this.sites = [...run.gems]
    this.cooldowns = new Map()
    this.collected = new Set()
    this.greens = 0
    this.units = 0
    this.multiplier = 1
    this.done = new Set()
    this.earned = new Set()
    this.energy = 60
    this.fuel = 4
    this.refreshSites()
    this.light()
  }
  // World angle from the moving head. The camera handles turns and face flips.
  bearing(position) {
    const g = this.run,
      head = g.body[0],
      l = g.level
    if (g.ended || g.countdown || g.flipping || this.trail || !l.width) return null
    const [x, y] = position ? [position.x, position.z] : point(head, l.hex)
    const h = l.width,
      w = h * (l.hex ? Math.sqrt(0.75) : 1)
    let angle = null,
      best = Infinity
    const consider = (k) => {
      const [q, r, s] = k.split(',').map(Number)
      if (s !== head.s) return
      const [tx, ty] = point({ q, r }, l.hex)
      let dx = tx - x,
        dy = ty - y
      if (l.topology === 'infinite') {
        dx -= Math.round(dx / w) * w
        dy -= Math.round(dy / h) * h
      }
      const d = dx * dx + dy * dy
      if (d && d < best) {
        best = d
        angle = Math.atan2(dx, -dy)
      }
    }
    g.ends.forEach(consider)
    if (angle === null) g.gems.forEach(consider)
    return angle
  }
  refreshSites() {
    const { serial, respawn } = this.rules
    const { gems: active, body, oldTail } = this.run
    const covered = new Set(body.map(key))
    if (oldTail) covered.add(key(oldTail))
    const offer = (k) => {
      if (!covered.has(k) && !this.collected.has(k) && !this.cooldowns.has(k)) active.add(k)
    }
    active.clear()
    if (serial && (respawn || this.greens < serial)) offer(this.sites[this.greens % serial])
    if (this.greens >= serial)
      for (let i = serial; i < this.sites.length; i++) offer(this.sites[i])
  }
  tick(dt, throttle) {
    for (const [k, remaining] of this.cooldowns) {
      if (remaining > dt) this.cooldowns.set(k, remaining - dt)
      else {
        this.cooldowns.delete(k)
        this.refreshSites()
      }
    }
    if (throttle <= 1) return throttle
    if (this.fuel <= 0) return 1
    this.fuel = Math.max(0, this.fuel - dt)
    return throttle
  }
  light() {
    const { paths, lanes, ends } = this.run
    this.active = paths.filter(
      ({ id, requires }) =>
        !this.done.has(id) &&
        (typeof requires === 'string' ? this.done.has(requires) : this.greens >= requires),
    )
    lanes.clear()
    ends.clear()
    for (const { keys } of this.active) {
      for (const k of keys) lanes.add(k)
      ends.add(keys[0])
      ends.add(keys.at(-1))
    }
    this.revision = (this.revision || 0) + 1
  }
  path(k) {
    const g = this.run
    if (this.trail) {
      const { route, i, dir } = this.trail
      if (route.keys[i + dir] === k) {
        this.trail.i += dir
        // Each edge pays only once, even after an aborted attempt in reverse.
        const edge = route.id + ':' + Math.min(i, i + dir)
        if (!this.earned.has(edge)) {
          this.earned.add(edge)
          this.units++
          g.award(10 * this.multiplier)
        }
        if (this.trail.i === 0 || this.trail.i === route.keys.length - 1) {
          this.done.add(route.id)
          this.units += this.rules.finish
          g.award(50 * this.multiplier)
          this.multiplier++
          this.trail = null
          if (this.rules.cycle && this.done.size === g.paths.length) {
            this.done.clear()
            this.earned.clear()
          }
          this.light()
          g.notify('path')
        }
        if (this.trail) return
      } else {
        this.trail = null
        this.multiplier = 1
        g.notify('miss')
      }
    }
    for (const route of this.active) {
      const i = route.keys.indexOf(k)
      if (i === 0 || i === route.keys.length - 1) {
        this.trail = { route, i, dir: i === 0 ? 1 : -1 }
        break
      }
    }
  }
  visit(k, tile) {
    const g = this.run
    if (g.stars.delete(k)) {
      this.energy = 100
      g.award(200)
      g.notify('star')
    }
    if (g.refills.delete(k)) {
      this.fuel = 4
      g.notify('refill')
    }
    if (g.gems.has(k)) {
      this.greens++
      this.units++
      this.energy = Math.min(100, this.energy + 15)
      tile.swell = true
      g.length++
      g.award(5 * this.multiplier)
      if (!this.rules.respawn) this.collected.add(k)
      else if (this.sites.indexOf(k) >= this.rules.serial) this.cooldowns.set(k, this.rules.respawn)
      this.refreshSites()
      this.light()
      g.notify('gem', k)
    }
    this.path(k)
  }
  damage(solid) {
    const g = this.run
    const cost = solid ? 3 : 2
    this.energy = Math.max(0, this.energy - (solid ? 45 : 25))
    // Cubes are fatal only at minimum length, even with a depleted gauge.
    if (g.length <= 2 || (!solid && !this.energy)) return g.end('lost', 'wall')
    g.length = Math.max(2, g.length - cost)
    g.body.splice(g.length)
    g.oldTail = null
    this.refreshSites()
    g.notify(solid ? 'solid' : 'damage')
  }
}
