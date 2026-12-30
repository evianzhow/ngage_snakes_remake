import { escapeHTML } from '../html.js'
import { tiles } from '../maps/format.js'
const diamondIcon =
  '<svg viewBox="-20 -20 40 40" aria-hidden="true"><path fill="#ffad13" d="M0 -16 12 0 0 16 -12 0Z"/><path fill="#fff385" d="M0 -16 12 0H-12Z"/></svg>'
const swatch = (code) =>
  code === '.'
    ? '<svg aria-hidden="true" viewBox="-20 -20 40 40"><path stroke="#9eafce" stroke-width="5" d="M-12 -12L12 12M12 -12L-12 12"/></svg>'
    : '<span class="sample" aria-hidden="true"></span>'

const paths = {
  reset: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  orbit: 'M2 12a10 5 0 1 0 20 0 10 5 0 1 0-20 0M12 2a5 10 0 1 0 0 20 5 10 0 1 0 0-20',
  paint: 'm4 16 12-12 4 4L8 20H4ZM14 6l4 4',
  pan: 'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',

  back: 'M20 12H4M11 5l-7 7 7 7',
  undo: 'M8 4 3 9l5 5M4 9h10a6 6 0 0 1 0 12H9',
  redo: 'M16 4l5 5-5 5M20 9H10a6 6 0 0 0 0 12h5',
  save: 'M3 3h14l4 4v14H3ZM7 3v7h10V3M8 21v-7h8v7',
  play: 'M6 3l14 9-14 9Z',
  edit: 'M4 16 16 4l4 4L8 20H4ZM14 6l4 4',
  delete: 'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7M14 10v7',
  export: 'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
  import: 'M12 16V4M7 9l5-5 5 5M4 15v6h16v-6',
  zoom: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6M10 6v8m-4-4h8',
  create: 'M12 4v16M4 12h16',
}
function button(cmd, label, icon, style = '', attributes = '') {
  return `<button type="button" data-cmd="${cmd}" title="${label}" aria-label="${label}" class="${style}" ${attributes}>
    ${icon ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[icon]}"/></svg>` : ''}
    <span>${label}</span></button>`
}
function gridIcon(hex) {
  let cells = ''
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++) {
      if (hex && Math.abs(x + y) > 1) continue
      const pos = hex ? [x * 15.6, y * 18 + x * 9] : [x * 17, y * 17]
      cells += `<path transform="translate(${pos})" fill="${x || y ? '#182d52' : 'currentColor'}"
      d="${hex ? 'M-9 0 -4.5 -8H4.5L9 0 4.5 8H-4.5Z' : 'M-7 -7H7V7H-7Z'}"/>`
    }
  return `<svg viewBox="-27 -27 54 54" aria-hidden="true">${cells}</svg>`
}
export function dimensions({ grid, size, version }) {
  if (version === 2) return (grid === 'hex' ? 'Hex' : 'Square') + ' · ' + size + ' × ' + size
  return grid === 'hex' ? `Hex · R${size}` : `Square · ${size} × ${size}`
}
export function setup(grid = 'square', firstSide = 1) {
  const [min, max] = [7, 32]
  return `<div class="maker setup"><div class="maker-inner">
    <header>${button('exit', 'Main menu', 'back', 'compact')}<h2>Map <em>Creator</em></h2>
    ${button('import', 'Import', 'import', 'mobile-icon')}<input type="file" hidden accept=".json,application/json" id="map-file"></header>
    <div class="panes">
    <form id="new-map">
      <h3>New map</h3>
      <div class="grid-choice">${['square', 'hex']
        .map(
          (type) =>
            `<button type="button" data-cmd="${type}" aria-pressed="${grid === type}">${gridIcon(type === 'hex')}${type}</button>`,
        )
        .join('')}</div>
      <div class="fields"><label>Map name<input id="new-name" placeholder="Untitled" maxlength="24" autocomplete="off"></label>
      <label>Side length<input type="number" inputmode="numeric" required id="map-size" min="${min}" max="${max}" value="16"></label></div>
      <p class="size-info">${min}–${max} tiles per side <span id="area"></span></p>
      <label>Edges <select id="new-topology"><option value="infinite">Infinite loop</option><option value="bordered">Bordered · flip over edge</option></select></label>
      <div class="first-face"><span>Edit first</span><div class="tabs">
      ${button('first-top', 'Top', null, '', `aria-pressed="${firstSide === 1}"`)}
      ${button('first-bottom', 'Underside', null, '', `aria-pressed="${firstSide === -1}"`)}
      </div></div>
      <button type="submit" class="accent">Create map <svg viewBox="0 0 24 24"><path d="${paths.create}"/></svg></button>
    </form>
    <section class="library"><div class="tabs">${button('saved', 'My maps')}${button('originals', 'Campaign')}</div>
      <div class="map-list"></div></section>
    </div><div role="status"></div></div></div>`
}
export function listView(maps, originals) {
  const hint = originals
    ? 'Open an editable copy of any course.'
    : 'Saved in this browser. Export a file to keep a backup.'
  return (
    `<p>${hint}</p>` +
    (maps.length
      ? maps
          .map(
            ({ map }, i) =>
              `<div class="map-item" data-index="${i}">
    ${gridIcon(map.grid === 'hex')}
    <div><strong>${escapeHTML(map.name)}</strong><small>${dimensions(map)} · ${map.time}s</small></div>
    ${
      originals
        ? button('copy', 'Copy', 'edit')
        : button('load', 'Play', 'play', 'compact') +
          button('edit', 'Edit', 'edit', 'compact') +
          button('delete', 'Delete', 'delete', 'compact')
    }
    </div>`,
          )
          .join('')
      : '<div class="empty">' +
        diamondIcon +
        '<strong>No saved maps yet</strong><p>Create a map or copy a campaign course.</p></div>')
  )
}
const brushes = ['*', '#', 'x', 'O', '>', 'L', 'S', '.']
export const guidance = {
  tint: 'Paint the top floor color. Speed tiles and paths take priority.',
  '*': 'Place a green Energy-Up.',
  '#': 'Impenetrable cube. Costs up to three segments. Fatal at minimum length.',
  x: 'Breakable pyramid. Shatters on impact and costs two segments.',
  O: 'Holes connect both faces. Erase to close.',
  '>': 'Fast tile. Can share an Energy-Up.',
  L: 'Place a bonus letter.',
  path: 'Extend the selected path. Tap an earlier tile to trim.',
  '<': 'Slow tile. Halves cruising speed.',
  A: 'Energy Max star, worth 200 points.',
  B: 'Red Boost Up. Restores boost.',
  S: 'Top only. Leave two clear tiles below the head.',
  '.': 'Click a tile to erase it. Right-click also erases.',
}
export function editing(map) {
  return `<div class="maker editing">
    <header>${button('back', 'Map library', 'back', 'compact')}
      <input id="map-name" aria-label="Map name" maxlength="24" value="${escapeHTML(map.name)}">
      <span class="state"></span>
      ${button('export', 'Export', 'export', 'compact')}${button('save', 'Save', 'save', 'mobile-icon')}${button('test', 'Play', 'play', 'accent')}</header>
    <div class="workbench">
      <section class="drawing">
        <div class="board-actions"><div class="tabs">${button('top', 'Top')}${map.faces.length > 1 ? button('bottom', 'Underside') : ''}</div>
          ${button('reset', 'Reset view', 'reset', 'compact')}${button('undo', 'Undo', 'undo', 'compact')}${button('redo', 'Redo', 'redo', 'compact')}${button('zoom', 'Zoom', 'zoom', 'compact')}</div>
        <div class="viewport"><span class="tile-info" hidden></span></div>
        <div class="readout"><div class="drag-tools" aria-label="Drag behavior">
          ${button('orbit', 'Orbit', 'orbit', '', 'data-mode-tool')}${button('paint', 'Paint', 'paint', '', 'data-mode-tool')}${button('pan', 'Pan', 'pan', '', 'data-mode-tool')}
        </div><span class="counts"></span></div>
      </section>
      <aside><div class="properties"><h3>Tiles</h3>
        <label>Timer <input id="map-time" aria-label="Timer in seconds" type="number" min="15" max="600" value="${map.time}"> s</label></div>
        <div class="palette">${(map.version === 2 ? [...brushes, '<', 'A', 'B', 'path'] : brushes)
          .map(
            (
              code,
            ) => `<button data-brush="${code}" title="${guidance[code]}" ${map.faces.length === 1 && code === 'O' ? 'disabled' : ''}>
          ${brushes.includes(code) ? swatch(code) : '<b>' + { '<': '−', A: '★', B: '♦', path: '▪▪▪' }[code] + '</b>'}${map.version === 2 ? { '*': 'Energy-Up', '#': 'Solid', x: 'Breakable', '>': 'Fast', path: 'Path' }[code] || tiles[code] : tiles[code]}</button>`,
          )
          .join('')}</div>
        ${map.version === 2 ? '<details class="course-rules"><summary>Course rules &amp; paths</summary><div id="course-rules"></div></details>' : ''}
        <p class="instructions">Choose a tool and click a tile. ${map.faces.length === 2 ? 'Use Top and Underside to edit each face.' : 'This course has one surface.'}</p>
        <div role="status"></div>
      </aside>
    </div>
  </div>`
}
