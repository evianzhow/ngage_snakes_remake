import { copyFileSync, readFileSync as read, writeFileSync as write } from 'node:fs'
copyFileSync('docs/screenshots/hex-run.png', 'dist/hex-run.png')
const license = read('LICENSE', 'utf8')
const notices = ['three', '@fontsource/orbitron', '@fontsource/space-grotesk', '@fontsource/space-mono']
  .map((name) => name + '\n' + read('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n\n')
// Resolve Vite's relative paths from the file that references each asset.
const index = new URL('../dist/index.html', import.meta.url)
const html = read(index, 'utf8')
  .replace(
    /<script type="module" crossorigin src="(.*?)"><\/script>/,
    (_, path) =>
      '<script type="module">' +
      read(new URL(path, index), 'utf8').replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="(.*?)">/,
    (_, path) => {
      const stylesheet = new URL(path, index)
      const css = read(stylesheet, 'utf8').replace(
        /url\((\.\/[^)]+\.woff2)\)/g,
        (_, font) => 'url(data:font/woff2;base64,' + read(new URL(font, stylesheet)).toString('base64') + ')',
      )
      return '<style>' + css + '</style>'
    },
  )
  .replace(
    '</body>',
    () =>
      '<template id="licenses">' +
      [license, notices].join('\n\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>',
  )
write('Snake-3D-Remake.html', html)
write('dist/LICENSE.txt', license)
write('dist/THIRD-PARTY.txt', notices)
