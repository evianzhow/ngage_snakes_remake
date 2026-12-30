import './editor.css'
import { maps, presetFiles } from '../maps/campaign.js'
import { rulesView, editRule } from './rules.js'
import { course, validate } from '../maps/format.js'
import { library, parse, serialize } from '../maps/library.js'
import { Draft } from './draft.js'
import { initialView, sideOf } from './camera.js'
import { mountBoard } from './board.js'
import { setup, editing, guidance, listView } from './views.js'

const storage = () => library(window.localStorage)
function download(map, presetFile) {
  const url = URL.createObjectURL(new Blob([serialize(map) + '\n'], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = presetFile ?? map.name.replace(/[^a-z0-9_-]+/gi, '-') + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function createEditor(root, play, exit, graphics) {
  let draft,
    presetFile,
    id,
    baseline,
    entries,
    originals = false,
    grid = 'square'
  let brush,
    view,
    board,
    firstSide = 1
  const el = (selector) => root.querySelector(selector)
  const active = () => !!el('.maker')
  const dirty = () => draft && JSON.stringify(draft.map) !== baseline
  const status = (message, error = false) => {
    const line = el('[role="status"]')
    if (!line) return
    line.textContent = message
    line.classList.toggle('error', error)
  }
  function updateSize() {
    const input = el('#map-size'),
      n = input.valueAsNumber
    el('#area').textContent = input.validity.valid ? n * n + ' tiles per face' : ''
  }
  function list() {
    let invalid = 0
    entries = []
    try {
      if (originals) entries = maps.map((map, i) => ({ map, file: presetFiles[i] }))
      else {
        const data = storage().list()
        entries = data.items
        invalid = data.invalid
      }
      status(invalid ? 'Some invalid browser entries were skipped.' : '', !!invalid)
    } catch {
      status('Local storage is unavailable. Use Export to keep a copy.', true)
    }
    el('.map-list').innerHTML = listView(entries, originals)
    el('[data-cmd="saved"]').setAttribute('aria-pressed', !originals)
    el('[data-cmd="originals"]').setAttribute('aria-pressed', originals)
  }
  function lobby() {
    board?.dispose()
    draft = board = null
    root.innerHTML = setup(grid, firstSide)
    list()
    updateSize()
  }
  function refresh() {
    const map = draft.map
    const face = sideOf(view) === 1 ? 0 : 1
    const count = map.sites
      ? map.sites.filter((p) => p[2] === face).length
      : map.faces[face].join('').match(/[+*]/g)?.length || 0
    if (map.version === 2) {
      const panel = el('#course-rules')
      const html = rulesView(draft)
      if (panel.dataset.version !== html) {
        panel.innerHTML = html
        panel.dataset.version = html
      }
      for (const id of ['name', 'time']) {
        const input = el('#map-' + id)
        if (document.activeElement !== input) input.value = map[id]
      }
    }
    el('.counts').textContent = (face ? 'Under' : 'Top') + ' · ' + count + ' food'
    el('.viewport').dataset.face = face ? 'bottom' : 'top'
    el('.viewport').dataset.mode = view.mode
    el('[data-cmd="zoom"]').setAttribute('aria-pressed', view.zoom > 1)
    for (const button of root.querySelectorAll('[data-mode-tool]'))
      button.setAttribute('aria-pressed', button.dataset.cmd === view.mode)
    el('.state').textContent = dirty() ? 'Unsaved' : 'Saved'
    for (const button of root.querySelectorAll('[data-brush]'))
      button.setAttribute('aria-pressed', button.dataset.brush === brush)
    for (const button of root.querySelectorAll('.tabs button'))
      button.setAttribute('aria-pressed', button.dataset.cmd === (face ? 'bottom' : 'top'))
    for (const cmd of ['undo', 'redo']) el('[data-cmd="' + cmd + '"]').disabled = !draft[cmd].length
  }
  function render() {
    root.innerHTML = editing(draft.map)
    board = mountBoard(el('.viewport'), draft, view, graphics, {
      brush: () => brush,
      feedback: (error) => status(error || guidance[brush], !!error),
      refresh,
    })
    refresh()
    status(
      draft.map.faces.length > 1
        ? 'Drag to flip. Scroll down for course rules and paths.'
        : 'Drag to rotate. Tap a tile to place food.',
    )
  }
  function open(map, savedId, file) {
    draft = new Draft(map)
    presetFile = file
    id = savedId
    baseline = id ? JSON.stringify(draft.map) : ''
    brush = '*'
    view = { ...initialView(savedId || map.faces.length === 1 ? 1 : firstSide), mode: 'orbit' }
    render()
  }
  function back() {
    if (!draft) return exit()
    if (dirty() && !confirm('Discard unsaved changes and return to the library?')) return
    lobby()
  }
  function launch(map) {
    validate(map, true)
    board?.dispose()
    board = null
    play(map)
  }
  root.addEventListener('submit', (e) => {
    if (e.target.id !== 'new-map') return
    e.preventDefault()
    try {
      const map = course(grid, el('#map-size').valueAsNumber, el('#new-topology').value)
      map.name = el('#new-name').value.trim() || 'Untitled'
      open(map)
    } catch (error) {
      status(error.message, true)
    }
  })
  root.addEventListener('input', (e) => {
    if (!active()) return
    const { id, value } = e.target
    if (id === 'map-size') return updateSize()
    if (id === 'map-name') draft.map.name = value
    else if (id === 'map-time') draft.map.time = Number(value)
    else return
    refresh()
  })
  function ruleChange(element) {
    try {
      editRule(draft, element, sideOf(view) === 1 ? 0 : 1)
      if (element.dataset.ruleAction === 'add' || element.dataset.rule === 'pathIndex')
        brush = 'path'
      status(guidance[brush])
    } catch (error) {
      status(error.message, true)
    }
    el('#course-rules').dataset.version = ''
    board.invalidate()
    refresh()
  }
  root.addEventListener('change', async (e) => {
    if (e.target.id === 'tint') {
      draft.tint = e.target.value
      brush = 'tint'
      status(guidance[brush])
      refresh()
      return
    }
    if (e.target.dataset.rule) return ruleChange(e.target)
    if (e.target.id !== 'map-file') return
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    try {
      if (file.size > 1048576) throw Error('Choose a map file under 1 MB.')
      const map = parse(await file.text())
      if (e.target.isConnected) open(map, undefined, presetFiles.find((name) => name === file.name))
    } catch (error) {
      status(error.message, true)
    }
  })
  root.addEventListener('click', (e) => {
    const button = e.target.closest('.maker button')
    if (!button) return
    const { cmd, brush: code } = button.dataset
    try {
      if (button.dataset.ruleAction) return ruleChange(button)
      if (code) {
        if (code === 'path') {
          el('.course-rules').open = true
          el('.course-rules').scrollIntoView({ block: 'nearest' })
        }
        brush = code
        status(guidance[brush])
        return refresh()
      }
      if (cmd === 'exit' || cmd === 'back') return back()
      if (cmd === 'square' || cmd === 'hex') {
        if (cmd === grid) return
        grid = cmd
        const name = el('#new-name').value
        lobby()
        el('#new-name').value = name
      }
      if (cmd === 'saved' || cmd === 'originals') {
        originals = cmd === 'originals'
        list()
      }
      if (cmd === 'first-top' || cmd === 'first-bottom') {
        firstSide = cmd === 'first-top' ? 1 : -1
        for (const option of root.querySelectorAll('.first-face button'))
          option.setAttribute('aria-pressed', option.dataset.cmd === cmd)
        return
      }
      if (cmd === 'import') el('#map-file').click()
      const item = button.closest('[data-index]')
      if (item) {
        const entry = entries[item.dataset.index]
        if (cmd === 'load') {
          try {
            launch(entry.map)
          } catch (error) {
            open(entry.map, entry.id)
            status(error.message, true)
          }
        }
        if (cmd === 'edit' || cmd === 'copy') open(parse(serialize(entry.map)), entry.id, entry.file)
        if (cmd === 'delete' && confirm('Delete “' + entry.map.name + '” from this browser?')) {
          storage().remove(entry.id)
          list()
        }
        return
      }
      if (!draft) return
      if (cmd === 'test') return launch(draft.map)
      if (cmd === 'export') return download(draft.map, presetFile)
      if (cmd === 'save') {
        id = storage().save(draft.map, id)
        baseline = JSON.stringify(draft.map)
        originals = false
        status('Saved to My maps in this browser.')
      }
      if (cmd === 'zoom') board.zoom(view.zoom > 1 ? 1 / view.zoom : 2)
      if (cmd === 'reset') {
        Object.assign(view, initialView(sideOf(view)))
        board.reset()
      }
      if (cmd === 'undo' || cmd === 'redo') {
        draft.history(cmd)
        board.invalidate()
      }
      if (cmd === 'top' || cmd === 'bottom') board.flip(cmd === 'top' ? 1 : -1)
      if (button.hasAttribute('data-mode-tool')) {
        view.mode = cmd
        status(
          {
            orbit: 'Drag to rotate. Drag vertically to flip.',
            paint: 'Drag across tiles to paint a line.',
            pan: 'Drag the map to reposition it.',
          }[cmd],
        )
      }
      refresh()
    } catch (error) {
      status(error.message, true)
    }
  })
  function keydown(e) {
    if (e.key === 'Escape') return back()
    if (!draft || e.target.matches('input,select')) return
    if ((e.ctrlKey || e.metaKey) && ['z', 'y'].includes(e.key.toLowerCase())) {
      e.preventDefault()
      draft.history(e.shiftKey || e.key === 'y' ? 'redo' : 'undo')
      board.invalidate()
      refresh()
    }
  }
  return { frame: (ms) => board?.draw(ms), resume: () => (draft ? render() : lobby()), keydown }
}
