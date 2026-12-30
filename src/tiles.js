import * as T from 'three'

// Distances are measured from the center to an edge. The square and hex
// floor, borders and hole rims all lie exactly in XZ, facing upward.
export function flatTile(hex, inner, outer) {
  const scale = hex ? 2 / Math.sqrt(3) : Math.SQRT2
  const sides = hex ? 6 : 4
  const angle = hex ? 0 : Math.PI / 4
  const geometry = inner
    ? new T.RingGeometry(inner * scale, outer * scale, sides, 1, angle)
    : new T.CircleGeometry(outer * scale, sides, angle)
  const vertices = geometry.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    vertices.setXYZ(i, vertices.getX(i), 0, -vertices.getY(i))
    geometry.attributes.normal.setXYZ(i, 0, 1, 0)
  }
  return geometry
}

export function tileModels(hex) {
  const prism = (w, h) =>
    hex
      ? new T.CylinderGeometry(w / Math.sqrt(3), w / Math.sqrt(3), h, 6, 1, false, Math.PI / 6)
      : new T.BoxGeometry(w, h, w)
  const basic = (color) => new T.MeshBasicMaterial({ color })
  // One flat band serves both faces, including during a pitch flip.
  const rim = new T.Mesh(
    flatTile(hex, 0.425, 0.49),
    new T.MeshBasicMaterial({ color: 0xe1beff, side: T.DoubleSide }),
  )
  // Flat-shaded violet pyramids and magenta cubes on both grid types.
  function wall(shape, base) {
    const geometry = shape.toNonIndexed()
    geometry.computeVertexNormals()
    const normals = geometry.attributes.normal
    const colors = []
    for (let i = 0; i < normals.count; i++) {
      const light = 0.65 + 0.55 * normals.getY(i) + 0.24 * normals.getX(i) - 0.16 * normals.getZ(i)
      new T.Color(base).multiplyScalar(Math.max(0.2, light)).toArray(colors, i * 3)
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    return new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true }))
  }
  const soft = wall(new T.ConeGeometry(hex ? 0.57 : 0.66, 0.72, 4, 1, false, Math.PI / 4), 0x861297)
  const solid = wall(new T.BoxGeometry(0.9, 0.9, 0.9), 0xd300ad)

  // Raised chevrons identify boost pads even under a diamond.
  const pad = new T.Group()
  const plate = new T.Mesh(prism(0.85, 0.08), basic(0x00aa00))
  pad.add(plate)
  const bar = new T.Mesh(new T.BoxGeometry(0.33, 0.03, 0.078), basic(0xc9faff))
  for (const row of [-0.09, 0.13])
    for (const side of [-1, 1]) {
      const mark = bar.clone()
      mark.rotation.y = -side * 0.6
      mark.position.set(0.123 * side, 0.045, row)
      pad.add(mark)
    }
  return { rim, soft, solid, pad }
}
