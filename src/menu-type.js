// Nine-unit capitals drawn on the wordmark grid. The DOM label remains
// available to assistive technology and to browsers in forced-color mode.
const capitals = {
  A: 'M2 0H6V1H7V2H8V9H6V6H2V9H0V2H1V1H2ZM2 2V4H6V2Z',
  B: 'M0 0H7V1H8V4H7V5H8V8H7V9H0ZM2 2V4H6V2ZM2 5V7H6V5Z',
  C: 'M1 0H8V2H2V7H8V9H1V8H0V1H1Z',
  D: 'M0 0H6V1H7V2H8V7H7V8H6V9H0ZM2 2V7H5V6H6V3H5V2Z',
  E: 'M0 0H8V2H2V3H7V5H2V7H8V9H0Z',
  G: 'M1 0H8V2H2V7H6V5H4V3H8V9H1V8H0V1H1Z',
  I: 'M0 0H2V9H0Z',
  L: 'M0 0H2V7H8V9H0Z',
  M: 'M0 0H2V1H3V2H5V1H6V0H8V9H6V4H5V6H3V4H2V9H0Z',
  N: 'M0 0H2V1H3V2H4V3H5V4H6V0H8V9H6V7H5V6H4V5H3V4H2V9H0Z',
  O: 'M1 0H7V1H8V8H7V9H1V8H0V1H1ZM2 2V7H6V2Z',
  P: 'M0 0H7V1H8V5H7V6H2V9H0ZM2 2V4H6V2Z',
  R: 'M0 0H7V1H8V5H6V6H7V7H8V9H6V8H5V7H4V6H2V9H0ZM2 2V4H6V2Z',
  S: 'M1 0H8V2H2V3H7V4H8V8H7V9H0V7H6V5H1V4H0V1H1Z',
  T: 'M0 0H8V2H5V9H3V2H0Z',
  U: 'M0 0H2V7H6V0H8V8H7V9H1V8H0Z',
  V: 'M0 0H2V5H3V6H5V5H6V0H8V6H7V7H6V8H5V9H3V8H2V7H1V6H0Z',
  X: 'M0 0H2V1H3V3H5V1H6V0H8V3H7V4H6V5H7V6H8V9H6V8H5V6H3V8H2V9H0V6H1V5H2V4H1V3H0Z',
  Y: 'M0 0H2V3H3V4H5V3H6V0H8V4H7V5H6V6H5V9H3V6H2V5H1V4H0Z',
}

export function menuType(label) {
  let width = 0, paths = ''
  for (const c of label.toUpperCase()) {
    if (c === ' ') width += 4
    else {
      if (!capitals[c]) return label
      paths += `<path transform="translate(${width})" d="${capitals[c]}"/>`
      width += c === 'I' ? 3.5 : 9.5
    }
  }
  return `<span>${label}</span><svg aria-hidden="true" class="menu-type" viewBox="-1 -1 ${width + 1} 11" fill-rule="evenodd">${paths}</svg>`
}
