import * as T from 'three'

// Split the actual model into its colored facets. All live shards share one
// dynamic triangle buffer, including bursts from consecutive pickups.
export function fragments() {
  const geometry = new T.BufferGeometry()
  const capacity = 256
  const points = new T.BufferAttribute(new Float32Array(capacity * 9), 3)
  const colors = new T.BufferAttribute(new Float32Array(capacity * 9), 3)
  geometry.setAttribute('position', points.setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('color', colors.setUsage(T.DynamicDrawUsage))
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  )
  mesh.frustumCulled = false
  mesh.visible = false
  const live = []
  const vector = new T.Vector3(),
    spin = new T.Quaternion()
  function burst(object, { kind, tile, velocity }, forward) {
    const wall = kind === 'block' || kind === 'solid'
    const snake = kind === 'snake'
    const side = tile.s
    object.updateWorldMatrix(true, true)
    // The snake already lives in unwrapped world coordinates.
    const shift = snake ? new T.Vector3() : new T.Vector3(tile.dx || 0, 0, tile.dz || 0)
    const origin = new T.Vector3().setFromMatrixPosition(object.matrixWorld)
    object.traverse((part) => {
      if (!part.isMesh) return
      const { attributes, index } = part.geometry
      const count = Math.min(part.geometry.drawRange.count, index ? index.count : attributes.position.count)
      for (let i = 0; i < count; i += 3) {
        const id = (j) => (index ? index.getX(i + j) : i + j)
        // Leave the thin bevel strips out of the shatter burst.
        if (kind === 'piece' && Math.abs(attributes.normal.getZ(id(0))) < 0.99) continue
        const corners = [0, 1, 2].map((j) =>
          new T.Vector3()
            .fromBufferAttribute(attributes.position, id(j))
            .applyMatrix4(part.matrixWorld),
        )
        const center = new T.Vector3()
          .add(corners[0])
          .add(corners[1])
          .add(corners[2])
          .multiplyScalar(1 / 3)
        const color = attributes.color
          ? new T.Color().fromBufferAttribute(attributes.color, id(0))
          : part.material.color.clone()
        const outward = snake ? new T.Vector3().randomDirection() : center.clone().sub(origin)
        outward.y = 0
        if (outward.lengthSq() < 0.0001) outward.set(Math.random() - 0.5, 0, Math.random() - 0.5)
        const v = outward.normalize().multiplyScalar((wall ? 2.5 : 1.75) + Math.random() * 1.6)
        v.addScaledVector(forward, 0.85 * velocity)
        if (snake) v.multiplyScalar(1.65)
        v.y = side * (1.5 + (snake ? 5 : 3) * Math.random())
        const axis = new T.Vector3().randomDirection()
        // Wide wall panels expose smaller pieces as the surface breaks.
        const size = wall ? 0.42 : 1
        for (const p of corners) p.sub(center).multiplyScalar(size)
        live.push({
          center: center.add(shift),
          corners,
          color,
          side,
          velocity: v,
          axis,
          angular: 6 + 11 * Math.random(),
          age: 0,
          life: (snake ? 0.65 : wall ? 0.52 : 0.35) + Math.random() * 0.18,
        })
      }
    })
    if (live.length > capacity) live.splice(0, live.length - capacity)
  }
  function update(dt) {
    let cursor = 0
    for (let i = live.length - 1; i >= 0; i--) {
      const shard = live[i]
      const t = shard.age,
        u = t / shard.life
      if (u >= 1) {
        live.splice(i, 1)
        continue
      }
      shard.age += dt
      spin.setFromAxisAngle(shard.axis, shard.angular * t)
      const flash = Math.max(0, 1 - t / 0.09) * 0.42
      const { r, g, b } = shard.color
      for (const p of shard.corners) {
        vector
          .copy(p)
          .applyQuaternion(spin)
          .multiplyScalar(1 - u * u)
        vector.add(shard.center).addScaledVector(shard.velocity, t)
        vector.y -= shard.side * 8.4 * t * t
        points.setXYZ(cursor, vector.x, vector.y, vector.z)
        colors.setXYZ(cursor++, r + flash, g + flash, b + flash)
      }
    }
    mesh.visible = cursor > 0
    geometry.setDrawRange(0, cursor)
    if (cursor) points.needsUpdate = colors.needsUpdate = true
  }
  return { mesh, burst, update }
}
