import { validate } from '../maps/format.js'
import { escapeHTML } from '../html.js'

const button = (cmd, label) =>
  '<button type="button" data-rule-action="' + cmd + '">' + label + '</button>'
const field = (key, label, value, step = 1) =>
  '<label>' +
  label +
  '<input data-rule="' +
  key +
  '" type="number" step="' +
  step +
  '" value="' +
  value +
  '"></label>'
const select = (key, label, value, options) =>
  '<label>' +
  label +
  '<select data-rule="' +
  key +
  '">' +
  options
    .map(
      ([id, text]) =>
        '<option value="' + id + '" ' + (value === id ? 'selected' : '') + '>' + text + '</option>',
    )
    .join('') +
  '</select></label>'
const choices = (names) => names.map((n) => [n, n])

export function rulesView(draft) {
  const { map } = draft
  const { rules, sites, paths } = map
  draft.siteIndex = Math.max(0, Math.min(sites.length - 1, draft.siteIndex))
  draft.pathIndex = Math.max(0, Math.min(paths.length - 1, draft.pathIndex))
  const path = paths[draft.pathIndex]
  return [
    select('topology', 'Edges', map.topology, choices(['infinite', 'bordered'])),
    field('speed', 'Tiles / sec', map.speed, 0.01),
    field('target', 'Evolve target', rules.target),
    field('finish', 'Path bonus', rules.finish),
    select('cycle', 'Repeat paths', String(rules.cycle), [
      ['false', 'No'],
      ['true', 'Yes'],
    ]),
    select('word', 'Letters', rules.word, choices(['NGAGE', 'SNAKES'])),
    '<label>Intro tip<input data-rule="hint" maxlength="160" value="' +
      escapeHTML(map.hint || '') +
      '"></label>',
    '<div><button type="button" data-brush="tint">Paint floor</button><input type="color" id="tint" aria-label="Top floor color" value="' +
      draft.tint +
      '"></div>',
    '<h3>Energy-Ups</h3>',
    field('serial', 'Ordered sites', rules.serial),
    field('respawn', 'Respawn (s)', rules.respawn),
    '<p>Ordered sites appear one at a time, then the rest open together. Set Respawn to 0 for single-use sites. With respawns enabled, ordered sites cycle and the rest use the delay.</p>',
    sites.length
      ? select(
          'siteIndex',
          'Site',
          draft.siteIndex,
          sites.map(([x, y, f], i) => [i, i + 1 + ' · ' + x + ', ' + y + (f ? ' under' : ' top')]),
        ) +
        '<div>' +
        button('earlier', 'Earlier') +
        button('later', 'Later') +
        button('remove', 'Remove') +
        '</div>'
      : '',
    '<h3>Power Paths</h3>',
    path
      ? select(
          'pathIndex',
          'Path',
          draft.pathIndex,
          paths.map(({ id, face }, i) => [i, id + (face ? ' · under' : ' · top')]),
        ) +
        select('gate', 'Unlock', typeof path.requires === 'string' ? path.requires : '', [
          ['', 'Green count'],
          ...paths.filter((p) => p !== path).map((p) => [p.id, 'After ' + p.id]),
        ]) +
        (typeof path.requires === 'number' ? field('requires', 'Greens', path.requires) : '') +
        '<p>' +
        path.cells.length +
        ' tiles · ' +
        path.cells.map((p) => p.join(',')).join(' → ') +
        '</p>'
      : '',
    '<div>' +
      button('add', 'Add path') +
      (path ? button('clear', 'Clear') + button('delete', 'Delete') : '') +
      '</div>',
    '<p>Choose Path to draw on this face. Tap an earlier cell to trim the route.</p>',
  ].join('')
}

export function editRule(draft, element, face) {
  const { rule: key, ruleAction: action } = element.dataset
  const { map } = draft
  const { paths, sites, rules } = map
  const path = paths[draft.pathIndex],
    i = draft.siteIndex
  const value = element.value
  if (key === 'siteIndex' || key === 'pathIndex') {
    draft[key] = Number(value)
    return
  }
  draft.begin()
  try {
    if (key === 'topology' || key === 'hint') map[key] = value
    else if (key === 'speed') map.speed = element.valueAsNumber
    else if (key === 'word') rules.word = value
    else if (key === 'cycle') rules.cycle = value === 'true'
    else if (key === 'gate') path.requires = value || 0
    else if (key === 'requires') path.requires = element.valueAsNumber
    else if (key) rules[key] = element.valueAsNumber
    else if (action === 'add') {
      let n = 1
      while (paths.some((p) => p.id === 'P' + n)) n++
      draft.pathIndex = paths.push({ id: 'P' + n, face, requires: 0, cells: [] }) - 1
    } else if (action === 'delete') {
      if (paths.some((p) => p.requires === path.id)) throw Error('Change dependent paths first.')
      paths.splice(draft.pathIndex, 1)
    } else if (action === 'clear') path.cells = []
    else if (action === 'remove') {
      sites.splice(i, 1)
      rules.serial = Math.min(rules.serial, sites.length)
    } else {
      const j = i + (action === 'earlier' ? -1 : 1)
      if (sites[j]) {
        sites.splice(j, 0, ...sites.splice(i, 1))
        draft.siteIndex = j
      }
    }
    validate(map)
    draft.commit()
  } catch (error) {
    Object.assign(map, draft.before)
    draft.before = null
    throw error
  }
}
