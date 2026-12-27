import * as T from 'three'
import { letterPickup } from '../letters.js'

// Capture all seven tools in one pass from the same meshes used on the map.
// Only the resulting small sprite sheet survives between editing sessions.
const sheets = new Map()
const tools = ['*', '#', 'x', 'O', '>', 'L', 'S']
export function populatePalette(root, { renderer, parts, diamond }, models, hex) {
  if (!sheets.has(hex)) {
    const scene = new T.Scene()
    const camera = new T.OrthographicCamera(-1, tools.length * 2 - 1, 1, -1, 0.1, 20)
    camera.position.z = 8
    const { rim, soft, solid, pad } = models
    const letter = letterPickup('N')
    const objects = [diamond, solid, soft, rim, pad, letter.glyph, parts.head]
    const scales = [1.32, 1.23, 1.46, 1.72, 1.7, 1.46, 1.85]
    objects.forEach((source, i) => {
      const object = source.clone()
      const group = new T.Group()
      group.position.x = i * 2
      group.rotation.set([0.3, 0.61, 0.61, 0.91, 0.86, 0.12, 1.13][i], 0, 0)
      object.rotation.y = [0.32, 0.54, 0.54, 0.44, 0.4, -0.39, Math.PI - 0.39][i]
      object.scale.setScalar(scales[i])
      group.add(object)
      scene.add(group)
    })
    renderer.setSize(80 * tools.length, 80, false)
    renderer.render(scene, camera)
    sheets.set(hex, renderer.domElement.toDataURL())
    letter.object.traverse((obj) => {
      obj.geometry?.dispose()
      obj.material?.dispose()
    })
  }
  for (const sample of root.querySelectorAll('.sample')) {
    const index = tools.indexOf(sample.parentElement.dataset.brush)
    sample.style.backgroundImage = 'url(' + sheets.get(hex) + ')'
    sample.style.backgroundSize = 100 * tools.length + '% 100%'
    sample.style.backgroundPosition = (100 * index) / (tools.length - 1) + '% 0'
  }
}
