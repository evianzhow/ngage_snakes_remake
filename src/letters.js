import * as T from 'three'

// Straight-cut silhouettes on an 80 × 100 grid. The A has a through-hole.
const outlines = {
  S: [
    [0, 0],
    [0, 20],
    [60, 20],
    [60, 40],
    [0, 40],
    [0, 100],
    [80, 100],
    [80, 80],
    [20, 80],
    [20, 60],
    [80, 60],
    [80, 0],
  ],
  K: [
    [0, 0],
    [0, 100],
    [20, 100],
    [20, 60],
    [55, 100],
    [80, 100],
    [37, 50],
    [80, 0],
    [55, 0],
    [20, 40],
    [20, 0],
  ],
  N: [
    [0, 0],
    [0, 100],
    [20, 100],
    [60, 38],
    [60, 100],
    [80, 100],
    [80, 0],
    [60, 0],
    [20, 62],
    [20, 0],
  ],
  G: [
    [15, 0],
    [0, 15],
    [0, 85],
    [15, 100],
    [65, 100],
    [80, 85],
    [80, 71],
    [60, 71],
    [60, 76],
    [55, 81],
    [25, 81],
    [20, 76],
    [20, 24],
    [25, 19],
    [60, 19],
    [60, 40],
    [41, 40],
    [41, 57],
    [80, 57],
    [80, 0],
  ],
  A: [
    [0, 0],
    [0, 74],
    [24, 100],
    [56, 100],
    [80, 74],
    [80, 0],
    [60, 0],
    [60, 27],
    [20, 27],
    [20, 0],
  ],
  E: [
    [0, 0],
    [0, 100],
    [78, 100],
    [78, 81],
    [20, 81],
    [20, 60],
    [64, 60],
    [64, 41],
    [20, 41],
    [20, 19],
    [78, 19],
    [78, 0],
  ],
}
const points = (path) => path.map(([x, y]) => new T.Vector2((x - 40) / 100, (y - 50) / 100))

function letterGeometry(letter) {
  const shape = new T.Shape(points(outlines[letter]))
  if (letter === 'A') {
    shape.holes.push(
      new T.Path(
        points([
          [20, 46],
          [60, 46],
          [60, 67],
          [48, 81],
          [32, 81],
          [20, 67],
        ]),
      ),
    )
  }
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: 0.19,
    steps: 1,
    bevelSegments: 1,
    bevelThickness: 0.032,
    bevelSize: 0.021,
  })
  geometry.center()
  // A bright face, single chamfer and contrasting side walls stay legible at low resolution.
  const normals = geometry.attributes.normal
  const colors = new T.Float32BufferAttribute(new Float32Array(normals.count * 3), 3)
  const color = new T.Color()
  for (let i = 0; i < normals.count; i++) {
    const z = Math.abs(normals.getZ(i))
    const light = normals.getY(i) - 0.52 * normals.getX(i)
    if (z > 0.99) color.set(0xffffff)
    else if (z > 0.01) color.set(light > 0 ? 0xfff4fa : 0x99bbcc)
    else color.set(light > 0.7 ? 0x99bbcc : light > 0 ? 0x667799 : 0x334455)
    colors.setXYZ(i, color.r, color.g, color.b)
  }
  geometry.setAttribute('color', colors)
  return geometry
}

const cycle = Math.PI * 2
// Ease through one full revolution, leaving a readable pose between turns.
function turn(t, start, duration) {
  const u = T.MathUtils.clamp((t - start) / duration, 0, 1)
  return cycle * u * u * (3 - 2 * u)
}

export function letterPickup(letter, side = 1) {
  const object = new T.Group()
  const glyph = new T.Mesh(letterGeometry(letter), new T.MeshBasicMaterial({ vertexColors: true }))
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.39, 8),
    new T.MeshBasicMaterial({
      color: 0x06051c,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.012
  object.add(glyph, shadow)
  if (side < 0) object.rotation.z = Math.PI

  function animate(t, heading) {
    const phase = t % 4.8
    const lift = Math.sin((t * cycle) / 1.6)
    glyph.position.y = 1.09 + lift * 0.145
    shadow.scale.setScalar(0.9 - lift * 0.12)
    const yaw = heading + 0.48 * Math.sin((phase * cycle) / 2.4) + turn(phase, 0.64, 1.52)
    const pitch = -0.29 + 0.08 * lift - turn(phase, 3.04, 1.12)
    glyph.rotation.set(pitch, yaw, 0, 'YXZ')
  }
  return { object, glyph, animate }
}
