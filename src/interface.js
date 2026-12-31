import { menuType } from './menu-type.js'
import { escapeHTML } from './html.js'
import { keysFor } from './controls.js'
import wordmark from './wordmark.svg?inline'
const icons = {
  credits:
    '<path fill="currentColor" stroke="none" d="M4 4h6v2h4V4h6v2h2v8h-2v2h-2v2h-2v2h-2v2h-4v-2H8v-2H6v-2H4v-2H2V6h2Z"/>',
  gear: '<circle cx="12" cy="12" r="3.3"/><path d="m10 2-.6 2.6-2.1 1.2-2.6-.7-2 3.6 1.9 1.9v2.8l-1.9 1.9 2 3.6 2.6-.7 2.1 1.2L10 22h4l.6-2.6 2.1-1.2 2.6.7 2-3.6-1.9-1.9v-2.8l1.9-1.9-2-3.6-2.6.7-2.1-1.2L14 2z"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
  expand: '<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
  contract: '<path d="M4 10h6V4m4 0v6h6m0 4h-6v6m-4 0v-6H4"/>',
  play: '<path fill="currentColor" d="m6 3 14 9-14 9z"/>',
  creator: '<path d="M4 4h9M4 4v16h16v-9M4 10h6M10 4v6M10 17l1-4L20 4l3 3-9 9Z"/>',
  levels: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  help: '<path d="M8 6h8q4 0 5 5l1 6q0 4-3 2l-3-3H8l-3 3q-3 2-3-2l1-6q1-5 5-5Zm-1 3v5m-2-2.5h4m6 .5h.25M18 10h.25"/>',
  trophy: '<path d="M7 4H3v3q0 5 5 5M17 4h4v3q0 5-5 5M7 3h10v5q0 7-5 7T7 8ZM12 15v5m-4 1h8"/>',
  pause: '<path stroke-width="4" d="M8 4v16m8-16v16"/>',
  back: '<path d="M21 12H3m8-8-8 8 8 8"/>',
  retry: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  home: '<path d="M2 11 12 3l10 8m-18 0v10h6v-7h4v7h6V11"/>',
  timer: '<circle cx="12" cy="13.5" r="8"/><path d="M10 2h4m-2 7v5l3 1"/>',
  gem: '<path d="M12 1 4 12l8 11 8-11ZM4 12h16M12 1v22"/>',
  sharpL: '<path d="m12 5-7 7 7 7m7-14-7 7 7 7"/>',
  sharpR: '<path d="m12 5 7 7-7 7M5 5l7 7-7 7"/>',
  fast: '<path d="m5 13 7-7 7 7m-14 6 7-7 7 7"/>',
  slow: '<path d="m5 5 7 7 7-7m-14 6 7 7 7-7"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  right: '<path d="m8 4 8 8-8 8"/>',
}
export const icon = (name) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
const action = (id, label) =>
  `<button class="action" data-do="${id}">${menuType(label)}</button>`
export const tool = (id, label, symbol) =>
  `<button aria-label="${label}" title="${label}" data-do="${id}">${icon(symbol)}</button>`
export const scoreText = (n) => String(n).padStart(6, '0')
export const home = (best) => `<section class="menu">
    <h1 aria-label="Snakes 3D Remake"><img src="${wordmark}" alt="Snakes 3D"> </h1>
    <div class="actions">
      ${action('start', 'Start game')}
      ${action('levels', 'Level select')}
      ${action('creator', 'Map creator')}
      ${action('help', 'Instructions')}
      ${action('settings', 'Options')}
      ${action('credits', 'Credits')}
    </div>
  </section>
  <footer><div class="record">${icon('trophy')}High score <b>${scoreText(best)}</b></div>
    <div class="keys"><kbd>↑</kbd> <kbd>↓</kbd> Navigate <kbd>Enter</kbd> Select</div></footer>`

import { levels } from './maps/campaign.js'
import { word } from './game.js'
export const num = (n) => String(n).padStart(2, '0')
export const timeText = (t) => num(Math.floor(Math.ceil(t) / 60)) + ':' + num(Math.ceil(t) % 60)
function slots(mask = 0) {
  return (
    '<div class="letters" aria-label="Letter collection">' +
    [...word]
      .map((l, i) => '<span class="' + (mask & (1 << i) ? 'found' : '') + '">' + l + '</span>')
      .join('') +
    '</div>'
  )
}
export function selectScreen(records, collected) {
  return `<div class="sheet"><div class="eyebrow"><i class="bars"></i>Single player</div><h2>Level select</h2>${slots(collected)}
    <div class="courses">${levels
      .map(
        (l, i) => `<button class="course" data-do="level${i}">
    <strong>${num(i + 1)}</strong><span>${escapeHTML(l.name)}<small>${l.hex ? 'Hex' : 'Square'} · ${l.time} s</small></span>
    ${records[i] ? '<em>' + icon('trophy') + scoreText(records[i]) + '</em>' : icon('right')}</button>`,
      )
      .join(
        '',
      )}</div><div class="score-nav">${back}<button class="return" data-do="scores">${icon('trophy')} High scores</button></div></div>`
}
export function scoresScreen(records) {
  const ranked = levels
    .map((l, i) => ({ name: l.name, score: records[i] }))
    .filter((l) => l.score)
    .sort((a, b) => b.score - a.score)
  return `<section class="sheet rankings"><h2>High scores</h2>
   ${ranked.length ? '<ol>' + ranked.map((l) => '<li>' + escapeHTML(l.name) + '<b class="hollow">' + scoreText(l.score) + '</b></li>').join('') + '</ol>' : '<p>Complete a level to record your first score.</p>'}
   <button class="return" data-do="levels">${icon('back')} Level select</button></section>`
}
const back = `<button class="return" data-do="back">${icon('back')} Back</button>`
export const creditsScreen = () => `
  <section class="acknowledgements" aria-labelledby="credits-title">
    <div class="eyebrow">${icon('credits')} Snakes 3D Remake</div>
    <h2 id="credits-title">Credits</h2>
    <section>
      <h3>Original game</h3>
      <a href="https://allaboutsymbian.com/images/ngage/manuals/User%20Manual%20snakes%20DLC.pdf" target="_blank" rel="noopener noreferrer">Snakes · N-Gage, 2005 <span aria-hidden="true">↗</span></a>
      <p>Developed by <strong>IOMO</strong> and published by <strong>Nokia</strong>.<br>Produced by J. Dan Scott.</p>
    </section>
    <section>
      <h3>Earlier remake</h3>
      <a href="https://raddev.itch.io/n-snakes" target="_blank" rel="noopener noreferrer">N-Snakes <span aria-hidden="true">↗</span></a>
      <p>Created by <strong>Achraf Rad</strong> (Saturn Games / Rad Games). Its vivid colors inspired our palette.</p>
    </section>
    <section>
      <h3>Browser edition</h3>
      <p>Snakes 3D Remake is an independent fan project built with Three.js. Thanks to the EKA2L1 team for making the original playable today.</p>
    </section>
    ${back}
  </section>`
export const helpScreen =
  () => `<div class="sheet guide"><div class="eyebrow"><i class="bars"></i>Single player</div><h2>How to play</h2>
<p>Empty the blue Evolve Bar before time runs out. Green Energy-Ups grow your snake and refill energy. Each campaign site works once. A covered pickup waits for your tail to pass. The amber arrow beside your head points to a lit path end or the nearest green.</p>
<p>Enter a blue Power Path at either bright end. Follow it to the other end to raise your multiplier and reveal new paths. Leave early and the multiplier resets. Your score and your progress are separate.</p>
<div class="control"><span>Turn left / right</span><div>${keysFor('left')} / ${keysFor('right')}</div></div>
<div class="control"><span>Boost / brake</span><div>${keysFor('fast')} / ${keysFor('slow')}</div></div>
<div class="control"><span>Sharp hex turns</span><div>${keysFor('sharpL')} / ${keysFor('sharpR')}</div></div>
<div class="control"><span>Pause / resume</span><div>${keysFor('pause')} <kbd>Esc</kbd></div></div>
<p class="touchhelp">Tap the left or right half to steer. On hex grids, tap a side for 60° or its double arrow for 120°. Tap Boost or Brake to lock the speed. Tap it again to cruise, or tap the other button to switch.</p>
<p>Steer relative to your head. Turn 90° on squares or 60° on hexes. Queue a turn just before the corner.</p>
<p>Green tiles accelerate you and red tiles slow you down. Red pickups refill boost. A silver star fills energy. Gather NGAGE across stages for an extra life. Spell SNAKES on Snaking for a bonus round.</p>
<p>Pyramids break. Cubes turn you toward open space and briefly slow you down. At two segments, either hit is fatal. Avoid your tail. Black holes and bordered edges take you underneath.</p>${back}</div>`

function speedButton(id, label) {
  return `<button class="speed" data-do="${id}" aria-pressed="false" aria-label="${label}">
    ${icon(id)}${label}<span class="lock">${icon('lock')}</span></button>`
}
function sharpButton(id, side) {
  return `<button class="sharp" data-do="${id}" aria-label="Sharp ${side}, 120 degrees">${icon(id)}120°</button>`
}
export function steeringTips(touch) {
  const tap = `<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round">
    <path d="M7 13a7 7 0 1 1 12 0M4 8H1M22 8h3"/>
    <path fill="#180078" d="M12 27 5 18q-1-3 3-3l3 3V9a2 2 0 0 1 4 0v6l9 2q3 1 2 5l-2 7H13Z"/>
  </svg>`
  const sides = ['left', 'right'].map((side) => `
    <div class="steer-tip">
      <span>${touch ? tap : keysFor(side)}</span>
      <b>${touch ? 'Tap ' : 'Turn '}${side}</b>
    </div>`).join('')
  return `<section class="lesson" role="dialog" aria-labelledby="lesson-title" aria-describedby="lesson-help">
    <header>
      <h2 id="lesson-title">How to turn</h2>
      <p id="lesson-help">${touch
        ? 'Tap once on the left or right half of the screen. No swiping needed.'
        : 'Press one key per turn. The snake moves forward on its own.'}</p>
    </header>
    <div id="steering-tips">${sides}</div>
    <div class="actions">${action('tutorial-next', 'Next')}</div>
  </section>`
}
export function hud(game, lifeImage) {
  const l = game.level
  const life = `<img src="${lifeImage}" alt="">`
  const label = game.custom
    ? 'Custom map'
    : game.bonusRound
      ? 'Bonus round'
      : 'Level ' + (game.index + 1)
  return `<div id="course-preview" aria-label="Level intro">
  <div class="preview-title"><span>${label}</span><strong>“${escapeHTML(l.name)}”</strong></div>
  <div id="preview-goal">${game.evolution ? 'Empty the bar' : 'Collect the diamonds'}<i></i>to progress</div>
  <div class="start-clock"><b class="hollow">${String(l.time).padStart(3, '0')}</b>seconds</div>
  <div class="stock" role="img" aria-label="${game.lives} ${game.lives === 1 ? 'life' : 'lives'}">${game.lives > 3 ? life + ' × ' + game.lives : life.repeat(game.lives)}</div>
  <div id="preview-hint"></div>
  </div><div id="hud">
  <div class="readings"><span id="points" class="hollow"></span><b id="score" class="hollow"></b><em id="multi" class="hollow"></em>
  <div id="evolve" role="progressbar" aria-label="Evolve remaining"><div id="fill"></div></div></div>
  <span hidden id="face"></span><div id="popups"></div><div id="statuses"></div><div id="callout"></div>
  <div class="clock"><i></i><b id="timer"></b></div>
  <div class="reservoirs"><div id="energy"></div><div id="fuel"></div></div>
  <div class="touch">
   ${l.hex ? sharpButton('sharpL', 'left') : ''}
   ${speedButton('slow', 'Brake')}${speedButton('fast', 'Boost')}
   ${l.hex ? sharpButton('sharpR', 'right') : ''}
 </div>
 </div><div id="overlay"></div>`
}
export function overlay(mode, g) {
  const won = mode === 'won',
    paused = mode === 'pause',
    last = g.index === levels.length - 1
  const over = !g.lives && !g.custom
  const next = last ? 'levels' : 'next'
  const title = paused
    ? 'Paused'
    : won
      ? g.custom
        ? 'Map clear'
        : g.bonusRound
          ? 'Extra life'
          : 'Map clear'
      : over
        ? 'Game over'
        : mode === 'timeout'
          ? 'Time up'
          : g.evolution
            ? g.cause === 'tail' ? 'Self collision' : 'Wall collision'
            : 'Shields down'
  const forward = won || (g.bonusRound && !paused)
  return `<div class="dialog"><div class="eyebrow">${g.custom ? 'Custom map' : g.bonusRound ? 'Bonus round' : 'Level ' + (g.index + 1)} · ${escapeHTML(g.level.name)}</div>
    <h2>${title}</h2>
    <p>${won ? 'Time bonus +' + g.bonus : g.progressUnits + ' / ' + g.total + ' progress'}<b class="hollow">${scoreText(g.score)}</b></p>
    ${g.custom ? '' : (g.map.rules.word === 'SNAKES' ? '<p>' + ('SNAKES'.slice(0, g.bonusLetters) + '·'.repeat(6 - g.bonusLetters)) + '</p>' : slots(g.collected)) + '<p>Lives × ' + g.lives + '</p>'}
    <div class="actions">
    ${paused ? action('resume', 'Resume') : ''}
    ${!g.custom && forward ? action(next, last ? 'Level select' : g.bonusLetters === 6 ? 'Bonus round' : 'Next level') : ''}
    ${!over && !g.bonusRound ? action('retry', paused || won || g.custom ? 'Restart' : 'Try again') : ''}
    ${g.custom ? action('creator', 'Map creator') : (!paused && !forward ? action('levels', 'Level select') : '') + action('menu', 'Main menu')}</div></div>`
}
