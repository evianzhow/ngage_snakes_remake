import { createEditor } from './editor/controller.js'
import '@fontsource/orbitron/latin-900.css'
import '@fontsource/orbitron/latin-700.css'
import '@fontsource/space-grotesk/latin-600.css'
import '@fontsource/space-mono/latin-700.css'
import './style.css'
import * as T from 'three'
import { snakeModels, gem, lifeIcon } from './models.js'
import './solo.css'
import { maps } from './maps/campaign.js'
import {
  home,
  tool,
  hud,
  steeringTips,
  creditsScreen,
  helpScreen,
  selectScreen,
  scoresScreen,
  overlay,
  scoreText,
} from './interface.js'
import { Run, fullSet } from './game.js'
import { wake, music, audio, sound } from './audio.js'
import { createArena } from './arena.js'
import { binding, configScreen, resetKeys, assign, actionFor, codeFor } from './controls.js'

const stage = document.querySelector('#stage')
const renderer = new T.WebGLRenderer({ canvas: stage, antialias: false, alpha: true })
const parts = snakeModels(),
  diamond = gem()

const framePeriod = 1000 / 30
const previewDuration = 3.25
let nextPaint = 0,
  elapsed = 0
function resize() {
  if (stage.classList.contains('map-board')) return
  // A low-resolution world with a native-resolution HUD. Keep small screens legible.
  const short = Math.min(innerWidth, innerHeight)
  const scale = game
    ? Math.min(1, Math.max(0.32, 240 / short), 840 / Math.max(innerWidth, innerHeight))
    : Math.min(0.5, 240 / short, 512 / Math.max(innerWidth, innerHeight))
  const width = Math.round(innerWidth * scale)
  const height = Math.round(innerHeight * scale)
  if (stage.width !== width || stage.height !== height) renderer.setSize(width, height, false)
  nextPaint = 0
}
window.addEventListener('resize', resize)

let slot = '',
  returnMode = 'home'
function configure(selected = '', feedback = '') {
  slot = selected
  const container = game ? $('#overlay') : main
  const position = container.querySelector('.config')?.scrollTop || 0
  container.innerHTML = configScreen(slot, feedback, hints)
  container.querySelector('.config').scrollTop = position
}
const $ = (s) => document.querySelector(s)
const main = $('main'),
  tools = $('#tools')
let game,
  arena,
  previewLeft = 0,
  mode,
  previous = 0,
  notice = '',
  noticeTime = 0,
  records = {},
  collected = 0,
  hints = false,
  enabled = true
const pressed = new Set()
const tutorialKey = 'snakes-steering-seen'
let steeringSeen = false
let touchInput = matchMedia('(pointer: coarse)').matches
let speedLock = ''
const touchLayout = matchMedia('(any-pointer: coarse), (max-width: 700px)')
function setSpeedLock(id) {
  speedLock = id
  for (const button of document.querySelectorAll('.touch .speed'))
    button.setAttribute('aria-pressed', String(button.dataset.do === id))
}
touchLayout.addEventListener('change', () => {
  if (!touchLayout.matches) setSpeedLock('')
})
// Keep the legacy course scores separate.
try {
  steeringSeen = localStorage.getItem(tutorialKey) === '1'
  hints = localStorage.getItem('coilshift-hints') === 'on'
  collected = Number(localStorage.getItem('snakes-solo-letters')) & fullSet
  const saved = JSON.parse(localStorage.getItem('snakes-solo-scores') || '{}')
  maps.forEach((_, i) => {
    if (Number.isSafeInteger(saved?.[i]) && saved[i] > 0) records[i] = saved[i]
  })
  enabled = localStorage.getItem('coilshift-sound') !== 'off'
} catch {}
audio(enabled)
function rememberSteering(seen) {
  steeringSeen = seen
  try {
    if (seen) localStorage.setItem(tutorialKey, '1')
    else localStorage.removeItem(tutorialKey)
  } catch {}
}
function setHints(value) {
  hints = value
  noticeTime = 0
  try {
    localStorage.setItem('coilshift-hints', hints ? 'on' : 'off')
  } catch {}
}
const creator = createEditor(main, begin, () => leave('home'), { renderer, parts, diamond, resize })
function toolbar() {
  if (mode === 'creator' || mode === 'tutorial') {
    tools.replaceChildren()
    return
  }
  tools.innerHTML =
    (['pause', 'help'].includes(mode) ? tool('settings', 'Configuration', 'gear') : '') +
    tool('sound', enabled ? 'Mute sound' : 'Enable sound', enabled ? 'sound' : 'mute') +
    (document.fullscreenEnabled
      ? tool(
          'screen',
          document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen',
          document.fullscreenElement ? 'contract' : 'expand',
        )
      : '') +
    (mode === 'play' ? tool('pause', 'Pause', 'pause') : '')
}
function show(next) {
  mode = next
  nextPaint = elapsed = 0
  pressed.clear()
  document.body.className = game ? 'playing ' + next : next
  if (mode === 'home' || mode === 'play') resize()
  if (mode === 'home') main.innerHTML = home(Math.max(0, ...Object.values(records)))
  if (mode === 'creator') creator.resume()
  if (mode === 'help') {
    main.innerHTML = helpScreen()
    main.querySelector('.guide-body').focus({ preventScroll: true })
  }
  if (mode === 'credits') main.innerHTML = creditsScreen()
  if (mode === 'scores') main.innerHTML = scoresScreen(records)
  if (mode === 'levels') main.innerHTML = selectScreen(records, collected)
  if (game) {
    const panel = $('#overlay')
    if (mode === 'tutorial') {
      panel.innerHTML = steeringTips(touchInput)
      panel.querySelector('button').focus({ preventScroll: true })
    } else panel.innerHTML = mode === 'play' || mode === 'dying' ? '' : overlay(mode, game)
  }
  if (mode === 'settings') configure()
  toolbar()
}
let lifeImage
function begin(source, lives = 3) {
  arena?.dispose()
  game = new Run(source, event, collected, lives)
  arena = createArena(game, parts, diamond, previewDuration)
  lifeImage ??= lifeIcon(renderer)
  main.innerHTML = hud(game, lifeImage)
  setSpeedLock('')
  previewLeft = previewDuration
  noticeTime = 0
  show('play')
  refresh()
}
function finishPreview() {
  previewLeft = 0
  if (!steeringSeen) show('tutorial')
}
function leave(next) {
  arena?.dispose()
  arena = null
  game = null
  show(next)
}
function event(kind, k) {
  if (kind === 'impact') {
    arena.fracture(k)
    sound(k.kind === 'block' ? 'damage' : k.kind === 'marker' ? 'gem' : k.kind, game.streak + 1)
    return
  }
  if (kind === 'award') {
    flash('#popups', k, 'hollow')
    return
  }
  if (!['gem', 'piece', 'damage', 'solid'].includes(kind))
    sound(kind === 'path' ? 'piece' : kind, game.streak)
  if (game.ended) {
    if (!game.custom && kind === 'won' && !game.bonusRound) {
      records[game.index] = Math.max(records[game.index] || 0, game.score)
      collected = game.collected
      try {
        localStorage.setItem('snakes-solo-scores', JSON.stringify(records))
        localStorage.setItem('snakes-solo-letters', String(collected))
      } catch {}
    }
    show(kind === 'won' ? 'won' : 'dying')
    return
  }
  if (['damage', 'wall', 'tail', 'solid'].includes(kind)) {
    arena.hit()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('#shade').animate([{ background: '#fffd' }, { background: 'transparent' }], 160)
  }
  const messages = {
    gem: 'Energy Up',
    star: 'Energy Max',
    refill: 'Boost Up',
    piece: game.bonusLetters
      ? 'SNAKES'.slice(0, game.bonusLetters)
      : game.collected
        ? 'Bonus letter'
        : 'Extra life',
    path: 'Power Path',
    miss: 'Path broken',
    boost: 'Speed boost',
    flip: game.body[0].s === 1 ? 'Underside' : 'Top side',
    solid: 'Solid wall',
    damage: 'Wall hit',
    tail: 'Tail hit',
    wall: 'Edge hit',
  }
  if (game.evolution && messages[kind]) flash('#statuses', messages[kind])
  if (kind === 'path' || kind === 'miss') flash('#popups', '×' + game.multi, 'hollow big')
  notice = messages[kind] || ''
  noticeTime = 1.4
}
function flash(target, text, style = '') {
  const node = document.createElement('b')
  node.textContent = text
  node.className = style
  node.onanimationend = () => node.remove()
  $(target).prepend(node)
  if ($(target).childElementCount > 4) $(target).lastChild.remove()
}
function act(id) {
  wake()
  if (id === 'settings') {
    returnMode = mode
    show('settings')
    return
  }
  if (id === 'done') {
    slot = ''
    show(returnMode)
    return
  }
  if (id.startsWith('bind-')) {
    configure(slot === id ? '' : id)
    return
  }
  if (id === 'hints') {
    setHints(!hints)
    configure()
    $('[data-do="hints"]').focus({ preventScroll: true })
    return
  }
  if (id === 'tutorial-next' && mode === 'tutorial') {
    rememberSteering(true)
    show('play')
    refresh()
    return
  }
  if (id === 'reset-prompts') {
    rememberSteering(false)
    configure('', 'Tutorial prompts will appear on your next run.')
    $('[data-do="reset-prompts"]').focus({ preventScroll: true })
    return
  }
  if (id === 'defaults') {
    resetKeys()
    setHints(false)
    configure('', 'Defaults restored.')
    return
  }
  if (id === 'sound') {
    enabled = !enabled
    audio(enabled)
    toolbar()
    try {
      localStorage.setItem('coilshift-sound', enabled ? 'on' : 'off')
    } catch {}
    sound('click')
    return
  }
  if (id === 'screen') {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else document.documentElement.requestFullscreen().catch(() => {})
    return
  }
  if (
    mode === 'play' &&
    (game.countdown > 0 || previewLeft > 0) &&
    ['fast', 'slow', 'sharpL', 'sharpR', 'left', 'right'].includes(id)
  )
    return
  if (mode === 'play' && ['left', 'right', 'sharpL', 'sharpR'].includes(id)) {
    game.steer({ left: -1, right: 1, sharpL: -2, sharpR: 2 }[id])
    sound('turn')
    return
  }
  if (mode === 'play' && (id === 'fast' || id === 'slow')) {
    setSpeedLock(speedLock === id ? '' : id)
    sound('click')
    return
  }
  sound('click')
  if (id === 'creator') return leave('creator')
  if (id === 'menu' || id === 'back') return leave(game?.custom ? 'creator' : 'home')
  if (id === 'scores' || id === 'levels' || id === 'help' || id === 'credits') leave(id)
  if (/^level\d+$/.test(id)) {
    const i = +id.slice(5)
    if (maps[i]) begin(i)
  }
  if (id === 'start') begin(0)
  if (id === 'retry' && (game.custom || game.lives))
    begin(
      game.custom ? game.map : game.index,
      game.custom ? 3 : game.ended && game.ended !== 'won' ? game.lives : game.entryLives,
    )
  if (id === 'next')
    begin(game.bonusRound ? 6 : game.bonusLetters === 6 ? maps.length : game.index + 1, game.lives)
  if (id === 'pause') show('pause')
  if (id === 'resume') show('play')
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('button')
  if (!button?.dataset.do) return
  // Touch controls act immediately on pointerdown. Accept assistive clicks too.
  if (button.closest('.touch') && e.detail !== 0) return
  act(button.dataset.do)
})
document.addEventListener('pointerdown', (e) => {
  touchInput = e.pointerType === 'touch' || e.pointerType === 'pen'
  if (mode !== 'play' || e.button !== 0) return
  const b = e.target.closest('button')
  if (!b && previewLeft > 0) {
    finishPreview()
    return
  }
  if (game.countdown > 0) return
  if (!b) act(e.clientX < innerWidth / 2 ? 'left' : 'right')
  else if (b.closest('.touch')) act(b.dataset.do)
})
window.addEventListener('keydown', (e) => {
  touchInput = false
  if (mode === 'dying') return
  if (mode === 'creator') return creator.keydown(e)
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const c = codeFor(e)
  // Let the browser scroll the guide and operate its disclosure with the keyboard.
  if (mode === 'help' && c !== 'Escape') return
  if (mode === 'settings' && slot) {
    e.preventDefault()
    if (e.repeat) return
    const selected = slot
    if (c === 'Escape') configure()
    else {
      const error = assign(slot, c)
      if (error) return configure(slot, error)
      configure('', 'Controls saved.')
    }
    document.querySelector('[data-do="' + selected + '"]').focus()
    return
  }
  const mapped = c === 'Escape' ? 'pause' : actionFor(c)
  if (mode === 'play') {
    if ((previewLeft > 0 || game.countdown > 0) && mapped !== 'pause') {
      if (c === 'Enter' && !e.repeat && previewLeft > 0) finishPreview()
      if (mapped || c === 'Enter') e.preventDefault()
      return
    }
    if (!mapped) return
    e.preventDefault()
    if (e.repeat) return
    if (mapped === 'slow' || mapped === 'fast') pressed.add(c)
    else act(mapped)
    return
  }
  if (mode === 'pause' && mapped === 'pause' && !document.activeElement.closest('button')) {
    e.preventDefault()
    if (!e.repeat) act('resume')
    return
  }
  if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space', 'Enter', 'Escape'].includes(c))
    return
  e.preventDefault()
  if (e.repeat) return
  if (c === 'Escape' && mode !== 'home')
    return act(
      mode === 'settings'
        ? 'done'
        : mode === 'pause'
          ? 'resume'
          : mode === 'scores'
            ? 'levels'
            : 'menu',
    )
  const menu = game ? $('#overlay') : main
  if (c === 'Enter' || c === 'Space') {
    const target = document.activeElement.closest('button, a') || menu.querySelector('button')
    return target?.click()
  }
  if (c.startsWith('Arrow')) {
    const items = [...menu.querySelectorAll('button, a')].filter(
      (el) => el.offsetHeight && !el.disabled,
    )
    const index = items.indexOf(document.activeElement)
    const inc =
      (c === 'ArrowUp' || c === 'ArrowLeft' ? -1 : 1) *
      (mode === 'levels' && ['ArrowUp', 'ArrowDown'].includes(c) && innerWidth > 700 ? 2 : 1)
    const next = index < 0 ? (inc > 0 ? 0 : items.length - 1) : (index + inc + items.length) % items.length
    items[next]?.focus()
  }
})
window.addEventListener('keyup', (e) => pressed.delete(codeFor(e)))
window.addEventListener('blur', () => {
  if (mode === 'play') show('pause')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') show('pause')
})
document.addEventListener('fullscreenchange', toolbar)
function write(selector, value) {
  const element = $(selector)
  if (element.textContent !== String(value)) element.textContent = value
}
function refresh() {
  const g = game
  for (const button of document.querySelectorAll('.touch button')) {
    if (button.disabled !== g.countdown > 0) button.disabled = g.countdown > 0
  }
  document.body.classList.toggle('survey', previewLeft > 0)
  document.body.classList.toggle('intro', !previewLeft && g.countdown > 1.73)
  if (previewLeft > 0) {
    const fade = Math.min(1, previewLeft / 0.16)
    document.body.style.setProperty('--preview-opacity', fade)
    $('#preview-hint').textContent = courseHint(g.level)
    return
  }
  write('#face', g.body[0].s === 1 ? 'Top' : 'Underside')
  write('#score', scoreText(g.score))
  write('#points', g.ended ? '' : g.points || '')
  write('#multi', '×' + g.multi)
  write('#timer', Math.ceil(g.time))
  const fraction = g.time / g.level.time
  $('.clock').style.setProperty('--remaining', Math.ceil(fraction * 8) * 45 + 'deg')
  $('.clock').classList.toggle('danger', g.time <= 10)
  document.body.classList.toggle('warning', mode === 'play' && g.time <= 10 && Math.floor(g.time * 3) % 2 === 0)
  const remaining = 100 * (1 - g.progressUnits / g.total)
  $('#fill').style.width = remaining + '%'
  $('#evolve').setAttribute('aria-valuenow', Math.ceil(remaining))
  $('#energy').style.width = (g.evolution?.energy ?? (g.shields * 100) / 3) + '%'
  $('#fuel').style.width = (g.evolution ? g.evolution.fuel * 25 : (g.boost / 1.55) * 100) + '%'
  let message = g.countdown > 0 ? '<strong>' + Math.ceil(g.countdown) + '</strong>' : ''
  if (hints) {
    if (g.evolution && g.evolution.trail) message += 'Follow the blue path'
    else if (g.evolution) message += g.level.name + ' · ' + Math.ceil(remaining) + '% left'
    else if (noticeTime > 0) message += notice
    else if (!g.next && !g.countdown) message = 'Turn now'
  }
  const callout = $('#callout')
  if (callout.innerHTML !== message) callout.innerHTML = message
}
function courseHint(level) {
  if (touchLayout.matches && level.hint.includes('{slow}'))
    return 'Blue pads accelerate. Tap Brake to lock it, then tap again to cruise.'
  if (game.custom) return level.hint
  return level.hint.replace(/\{(\w+)\}/g, (_, id) => {
    if (touchLayout.matches) return { sharpL: '‹‹', sharpR: '››' }[id]
    return binding(id)
  })
}
function frame(ms) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.15, (ms - previous) / 1000)
  previous = ms
  // Input, audio and the movement clock continue between rendered frames.
  if (mode === 'play' && previewLeft > 0) {
    previewLeft = Math.max(0, previewLeft - dt)
    if (!previewLeft) finishPreview()
  } else if (mode === 'play') {
    // A held key temporarily overrides the touch lock.
    const input = Array.from(pressed, actionFor)
    const pace = input.includes('slow') ? 'slow' : input.includes('fast') ? 'fast' : speedLock
    const speed = pace === 'slow' ? 0.54 : pace === 'fast' ? 1.74 : 1
    noticeTime -= dt
    game.update(dt, speed)
    elapsed += dt
  } else if (mode === 'dying' || mode === 'won') {
    elapsed += dt
  }
  music(mode === 'play')
  if (ms + 0.1 < nextPaint) return
  if (!nextPaint || ms - nextPaint >= framePeriod) nextPaint = ms
  nextPaint += framePeriod
  if (mode === 'creator') return creator.frame(ms)
  const ratio = innerWidth / innerHeight
  if (game) {
    if (previewLeft > 0) arena.preview(renderer, ratio, 1 - previewLeft / previewDuration)
    else arena.draw(renderer, elapsed, ratio, mode === 'tutorial')
    if (mode === 'dying' && arena.deathFinished) show(game.ended)
    if (mode !== 'tutorial') refresh()
  }
  elapsed = 0
}
show('home')
requestAnimationFrame(frame)
