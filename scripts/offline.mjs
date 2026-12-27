import { readFileSync as read, writeFileSync as write } from 'node:fs'
const notices = ['three', '@fontsource/orbitron', '@fontsource/space-grotesk', '@fontsource/space-mono']
  .map((name) => name + '\n' + read('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n\n')
const html = read('dist/index.html', 'utf8')
  .replace(
    /<script type="module" crossorigin src="(.*?)"><\/script>/,
    (_, path) =>
      '<script type="module">' +
      read('dist' + path, 'utf8').replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="(.*?)">/,
    (_, path) =>
      '<style>' +
      read('dist' + path, 'utf8').replace(
        /url\((\/assets\/[^)]+)\)/g,
        (_, font) => 'url(data:font/woff2;base64,' + read('dist' + font).toString('base64') + ')',
      ) +
      '</style>',
  )
  .replace(
    '</body>',
    () =>
      '<template id="licenses">' +
      notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>',
  )
write('Snake-3D-Remake.html', html)
write('dist/THIRD-PARTY.txt', notices)
