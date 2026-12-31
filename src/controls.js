const storage = 'coilshift-keys'
const defaults = {
  left: ['KeyQ', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  fast: ['KeyW', 'ArrowUp'],
  slow: ['KeyS', 'ArrowDown'],
  sharpL: ['KeyA', ''],
  sharpR: ['KeyE', ''],
  pause: ['Space', 'KeyP'],
}
const labels = {
  left: 'Turn left',
  right: 'Turn right',
  fast: 'Boost',
  slow: 'Brake',
  sharpL: 'Sharp left · Hex',
  sharpR: 'Sharp right · Hex',
  pause: 'Pause / resume',
}
const special = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  ShiftLeft: 'L Shift',
  ShiftRight: 'R Shift',
  Backquote: '`',
  Semicolon: ';',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backslash: '\\',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Minus: '-',
  Equal: '+',
  Space: 'Space',
  Enter: 'Enter',
  CapsLock: 'Caps',
  Home: 'Home',
  End: 'End',
  PageUp: 'PgUp',
  PageDown: 'PgDn',
}
let keys = structuredClone(defaults)
const allowed = (k) =>
  typeof k === 'string' && (/^(Key[A-Z]|Digit\d|Numpad\d)$/.test(k) || Object.hasOwn(special, k))
try {
  const saved = JSON.parse(localStorage.getItem(storage))
  if (
    Object.keys(keys).every(
      (id) =>
        Array.isArray(saved?.[id]) &&
        saved[id].length === 2 &&
        allowed(saved[id][0]) &&
        (allowed(saved[id][1]) || saved[id][1] === ''),
    )
  ) {
    for (const id of Object.keys(keys)) keys[id] = saved[id]
  }
} catch {}
const display = (k) => special[k] || k.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ') || '—'
export const binding = (id, i = 0) => display(keys[id][i])
export const keysFor = (id) =>
  keys[id]
    .filter(Boolean)
    .map((k) => '<kbd>' + display(k) + '</kbd>')
    .join(' ')
export const actionFor = (k) => Object.keys(keys).find((id) => k && keys[id].includes(k))
// Match the printed character on QWERTY and AZERTY layouts.
export const codeFor = (e) => (/^[a-z]$/i.test(e.key) ? 'Key' + e.key.toUpperCase() : e.code)
function save() {
  try {
    localStorage.setItem(storage, JSON.stringify(keys))
  } catch {}
}
export function resetKeys() {
  keys = structuredClone(defaults)
  save()
}
export function assign(slot, code) {
  const [, id, index] = slot.split('-')
  if (code === 'Delete' || code === 'Backspace') {
    if (index === '0') return 'Choose a primary key. Only alternate keys can be cleared.'
    code = ''
  } else if (!allowed(code)) return 'Choose a letter, number, arrow or another supported key.'
  const conflict = actionFor(code)
  const old = keys[id][index]
  if (conflict) {
    const other = keys[conflict].indexOf(code)
    if (!old && other === 0) return 'That’s a primary key. Choose a free key or swap two primary keys.'
    keys[conflict][other] = old
  }
  keys[id][index] = code
  save()
  return ''
}
export function configScreen(slot = '', feedback = '', hints = false) {
  const rows = Object.entries(labels)
    .map(
      ([id, text]) =>
        '<div class="binding"><span>' +
        text +
        '</span>' +
        keys[id]
          .map((k, i) => {
            const name = 'bind-' + id + '-' + i
            return (
              '<button data-do="' +
              name +
              '" class="' +
              (slot === name ? 'listening' : '') +
              '" aria-label="' +
              text +
              (i ? ' alternate' : ' primary') +
              '">' +
              (slot === name ? '…' : display(k)) +
              '</button>'
            )
          })
          .join('') +
        '</div>',
    )
    .join('')
  return `<div class="sheet config">
   <div class="eyebrow"><i class="bars"></i>Configuration</div>
   <div class="config-heading">
     <h2>Controls</h2>
     <button data-do="hints" role="switch" aria-label="Toast hints" aria-checked="${hints}">Toast hints <span>${hints ? 'On' : 'Off'}</span></button>
   </div>
   <div class="binding legend"><span>Action</span><span>Primary</span><span>Alt</span></div>${rows}
   <p role="status">${feedback || (slot ? 'Press a key. Esc cancels. Delete clears an alternate.' : 'Select a key to change it. Assigned keys swap automatically.')}</p>
   <button class="return reset-prompts" data-do="reset-prompts">Reset tutorial prompts</button>
   <div class="config-footer"><button class="return" data-do="done">← Back</button><button class="return" data-do="defaults">Reset defaults</button></div>
  </div>`
}
