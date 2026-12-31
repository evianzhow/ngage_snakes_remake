// Small, static silhouettes in the same colors as the playfield.
const diamond = (light, mid, dark) => `
  <path fill="${mid}" d="M16 1 28 15 16 31 4 15Z"/>
  <path fill="${light}" d="M16 1 13 17 28 15Z"/>
  <path fill="${dark}" d="M4 15 13 17 28 15 16 31Z"/>
  <path fill="${mid}" d="M13 17 28 15 16 31Z"/>`
const tile = (color) => `<path fill="${color}" d="M1 16 16 7 31 16 16 25Z"/>`
const symbols = {
  energy: diamond('#22ff22', '#00cc00', '#006600'),
  boost: diamond('#ff5544', '#ff2211', '#aa1100'),
  star: '<path fill="#eef" d="M16 1 20 11 31 12 22 19 25 30 16 24 7 30 10 19 1 12 12 11Z"/>',
  N: '<path fill="white" d="M6 28V4h5l10 14V4h5v24h-5L11 14v14Z"/>',
  S: '<path fill="white" d="M6 4h20v5H11v5h15v14H6v-5h15v-5H6Z"/>',
  path: tile('#245bff') + '<path fill="#def" d="M9 12 16 8 23 12 16 16Z"/>',
  arrow: '<path fill="#ffce52" d="M1 26 16 5 31 26 16 20Z"/>',
  fast: tile('#0c0'),
  slow: tile('#d11'),
  pyramid: '<path fill="#b32ccc" d="M1 22 16 3 31 22 16 29Z"/><path fill="#741188" d="M1 22 16 3V29Z"/>',
  cube: '<path fill="#f530cd" d="M2 9 16 2 30 9V24L16 31 2 24Z"/><path fill="#970079" d="M2 9 16 16V31L2 24Z"/><path fill="#ce00a8" d="M30 9 16 16V31L30 24Z"/>',
  hole: '<path fill="black" stroke="#e1beff" stroke-width="2" d="M2 16 16 8 30 16 16 24Z"/>',
}

function row(symbol, name, effect) {
  return `<tr>
    <th scope="row"><div><svg viewBox="0 0 32 32" aria-hidden="true">${symbols[symbol]}</svg>${name}</div></th>
    <td>${effect}</td>
  </tr>`
}

export const itemGuide = `
  <table aria-label="Items and effects">
    <thead><tr><th scope="col">Item</th><th scope="col">Effect</th></tr></thead>
    <tbody>
      ${row('energy', 'Green diamond', 'Shrinks the bar. +15 energy, +1 segment.')}
      ${row('star', 'Silver star', 'Full energy, +200 points.')}
      ${row('boost', 'Red diamond', 'Full boost (4 seconds).')}
      ${row('N', 'NGAGE', 'Spell it for an extra life (levels 1–5 or 7–11).')}
      ${row('S', 'SNAKES', 'Spell it and clear level 6 for a bonus round.')}
    </tbody>
    <tbody>
      ${row('path', 'Power Path', 'Follow end to end to shrink the bar and raise your multiplier.')}
      ${row('arrow', 'Amber arrow', 'Points to a path end or a green diamond.')}
      ${row('fast', 'Green tile', 'Speeds you up.')}
      ${row('slow', 'Red tile', 'Slows you down.')}
      ${row('hole', 'Black hole', 'Flips the map, like a bordered edge.')}
    </tbody>
    <tbody>
      ${row('pyramid', 'Pyramid', 'Breaks. Costs 25 energy and up to 2 segments.')}
      ${row('cube', 'Cube', 'Deflects you. Costs 45 energy and up to 3 segments.')}
    </tbody>
  </table>
  <p>Avoid your tail. At 2 segments, either wall costs a life.</p>`
