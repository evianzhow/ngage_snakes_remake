// Small Web Audio synth. All sounds originate in the browser.
let ctx,
  out,
  muted = false,
  beat = 0
export function audio(enable) {
  muted = !enable
  if (out) out.gain.setTargetAtTime(muted ? 0 : 0.21, ctx.currentTime, 0.03)
}
export function wake() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = muted ? 0 : 0.21
    out.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
}
function note(f, vol = 0.3, len = 0.24, delay = 0, type = 'sine', end = f) {
  if (!ctx || muted) return
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + delay
  o.type = type
  o.frequency.setValueAtTime(f, t)
  o.frequency.exponentialRampToValueAtTime(end, t + len)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g).connect(out)
  o.start(t)
  o.stop(t + len)
}
export function sound(kind, n = 0) {
  if (kind === 'gem') {
    const f = [523, 659, 784, 988, 1046, 1318, 1568, 1976][(n - 1) % 8]
    note(f, 0.45)
    note(f * 2, 0.12, 0.32)
  } else if (kind === 'won' || kind === 'piece') {
    ;[392, 523, 659, 784, 1046].forEach((v, i) => note(v, 0.6, 0.65, 0.11 * i, 'triangle'))
  } else if (['lost', 'solid', 'damage', 'timeout', 'wall', 'tail'].includes(kind)) {
    note(180, 0.55, 0.55, 0, 'sawtooth', 34)
    note(90, 0.7, 0.4, 0, 'triangle', 25)
  } else if (kind === 'boost' || kind === 'flip') note(140, 0.28, 0.56, 0, 'triangle', 960)
  else if (kind === 'turn') note(240, 0.2, 0.12, 0, 'sine', 540)
  else note(590, 0.32, 0.14, 0, 'sine', 850)
}
export function music(active) {
  if (!active || !ctx || muted || ctx.currentTime < beat) return
  const i = Math.floor(ctx.currentTime * 4)
  beat = (i + 1) / 4
  const f = [65.41, 49, 55, 43.65][(i >> 4) % 4]
  if (i % 2 === 0) note(f, 0.32, 0.42, 0, 'triangle')
  if (i % 4 === 0) note(150, 0.3, 0.2, 0, 'sine', 32)
  if ([1, 6, 11, 13].includes(i % 16)) note(f * [4, 6, 8, 9][i % 4], 0.089, 0.6)
}
