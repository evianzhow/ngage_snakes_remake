import * as T from 'three'

// Flat colors per triangle. All coordinates are local to the polygon.
function solid() {
  const pts = [],
    rgb = []
  function face(color, ...p) {
    const c = new T.Color(color)
    for (let i = 2; i < p.length; i++) {
      for (const v of [p[0], p[i - 1], p[i]]) {
        pts.push(...v)
        rgb.push(c.r, c.g, c.b)
      }
    }
  }
  function mesh() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    return new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  }
  return { face, mesh }
}

// The point faces local +Z. The white perimeter and dark keel keep the
// silhouette distinct when the camera looks along a diagonal lane.
export function snakeModels() {
  const { face, mesh } = solid()
  const tip = [0, 0.19, 0.85],
    spine = [0, 0.315, -0.04],
    notch = [0, 0.22, -0.19]
  for (const sign of [-1, 1]) {
    const wing = [sign * 0.36, 0.176, -0.35]
    const inner = [sign * 0.315, 0.19, -0.29]
    const chin = [sign * 0.318, 0.052, -0.28]
    const nose = [0, 0.084, 0.78]
    face(0x880000, tip, nose, chin, wing)
    face(0xe3ffff, tip, wing, inner)
    face(sign === 1 ? 0xcc0000 : 0xff2222, tip, inner, spine)
    face(sign === 1 ? 0xaa0000 : 0xee1111, spine, inner, notch)
    face(0xcbffff, notch, inner, wing)
    face(0x660000, wing, chin, [0, 0.04, -0.145], notch)
    face(0x440000, nose, chin, [0, 0.04, -0.145])
    // A narrow outlined dart set into each wing.
    face(
      0x990000,
      [sign * 0.206, 0.229, -0.112],
      [sign * 0.092, 0.248, 0.228],
      [sign * 0.135, 0.259, -0.036],
    )
  }
  return { head: mesh() }
}

// One continuous faceted mesh. Cross-sections meet at miter joints on
// grid corners. The last tile narrows to a point along the traveled path.
export function bodyMesh() {
  const geometry = new T.BufferGeometry()
  let positions, colors
  function allocate(count) {
    positions = new Float32Array(count)
    colors = new Float32Array(count)
    for (const [name, data] of [
      ['position', positions],
      ['color', colors],
    ]) {
      geometry.setAttribute(name, new T.BufferAttribute(data, 3).setUsage(T.DynamicDrawUsage))
    }
  }
  allocate(18000)
  const obj = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
  )
  obj.frustumCulled = false
  const palette = [0x660000, 0xd0ffff, 0xff1111, 0xdd0000, 0xd0ffff, 0x880000, 0x440000].map(
    (c) => new T.Color(c),
  )
  const seam = new T.Color(0xffffff)
  function update(nodes) {
    // A link has seven quads plus up to seven more for its seam. Large
    // custom courses and chains of flips can exceed the original buffer.
    const required = (nodes.length - 1) * 14 * 6 * 3
    if (required > positions.length) {
      geometry.dispose()
      allocate(Math.max(required, positions.length * 2))
    }
    let cursor = 0
    const put = (pt, c) => {
      pt.toArray(positions, cursor)
      c.toArray(colors, cursor)
      cursor += 3
    }
    const quad = (a, b, c, d, color) => {
      put(a, color)
      put(b, color)
      put(c, color)
      put(a, color)
      put(c, color)
      put(d, color)
    }
    const end = nodes.at(-1).distance
    function lateral(a, b, normal) {
      const side = normal.clone().cross(b.clone().sub(a))
      if (side.lengthSq() < 1e-7) return new T.Vector3(1, 0, 0)
      return side.normalize()
    }
    let last
    for (let i = 0; i < nodes.length; i++) {
      const { p, up, distance } = nodes[i]
      const a = nodes[i - 1]?.p,
        b = nodes[i + 1]?.p
      const u = lateral(a || p, a ? p : b, up),
        v = lateral(b ? p : a, b || p, up)
      const axis = u
        .clone()
        .add(v)
        .divideScalar(Math.max(0.6, 1 + u.dot(v)))
      const taper =
        (nodes[i].swell ? 1.7 : 1) * Math.min(1, Math.max(0.006, (end - distance) / 1.04))
      const pt = (x, y) =>
        p
          .clone()
          .addScaledVector(axis, x * taper)
          .addScaledVector(up, 0.085 + (y - 0.085) * taper)
      const row = [
        pt(-0.192, 0.014),
        pt(-0.192, 0.134),
        pt(-0.171, 0.166),
        pt(0, 0.202),
        pt(0.171, 0.166),
        pt(0.192, 0.134),
        pt(0.192, 0.014),
      ]
      if (last) {
        const mark = i < nodes.length - 1 && nodes[i].joint
        const lip = mark ? row.map((q, k) => q.clone().lerp(last[k], 0.045)) : row
        for (let j = 0; j < 7; j++) {
          const k = (j + 1) % 7
          quad(last[j], last[k], lip[k], lip[j], palette[j])
          if (mark) quad(lip[j], lip[k], row[k], row[j], j === 2 || j === 3 ? seam : palette[j])
        }
      }
      last = row
    }
    geometry.setDrawRange(0, cursor / 3)
    for (const attr of Object.values(geometry.attributes)) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, cursor)
      attr.needsUpdate = true
    }
  }
  return { obj, update }
}
// A two-segment snake halfway through a turn. Use private meshes so the
// high-contrast monochrome palette never reaches the playable snake.
export function lifeIcon(renderer) {
  const { head } = snakeModels()
  const tail = bodyMesh()
  const up = new T.Vector3(0, 1, 0)
  tail.update([
    { p: new T.Vector3(), up, distance: 0 },
    { p: new T.Vector3(0, 0, -0.5), up, distance: 0.5, joint: true },
    { p: new T.Vector3(Math.sqrt(3) / 4, 0, -0.75), up, distance: 1 },
  ])
  const scene = new T.Scene()
  for (const mesh of [head, tail.obj]) {
    const { color } = mesh.geometry.attributes
    const count = Math.min(color.count, mesh.geometry.drawRange.count)
    for (let i = 0; i < count; i++) {
      const shade = color.getY(i) > 0.5 ? 1 : color.getX(i) ** 3.6
      color.setXYZ(i, shade, shade, shade)
    }
    scene.add(mesh)
  }
  const camera = new T.OrthographicCamera(-0.94, 0.94, 0.47, -0.47, 0.1, 16)
  camera.position.set(-3.5, 6.8, -0.45)
  camera.lookAt(0, 0.16, 0)
  const size = renderer.getSize(new T.Vector2())
  renderer.setSize(384, 192, false)
  renderer.render(scene, camera)
  const image = renderer.domElement.toDataURL()
  renderer.setSize(size.x, size.y, false)
  for (const mesh of scene.children) {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  return image
}

export function gem() {
  const { face, mesh } = solid()
  const mid = [
    [0, 0, 0.55],
    [0.55, 0, 0],
    [0, 0, -0.55],
    [-0.55, 0, 0],
  ]
  for (let i = 0; i < 4; i++) {
    const a = mid[i],
      b = mid[(i + 1) % 4]
    face(i % 2 ? 0x22ff22 : 0x00cc00, a, b, [0, 0.72, 0])
    face(i % 2 ? 0x009900 : 0x006600, a, b, [0, -0.72, 0])
  }
  return mesh()
}
