import * as T from 'three'

// Repeat one canonical patch around the camera. Only the player, camera and
// particles travel in unwrapped space. Copies never own gameplay state.
export function periodic(scene, world, level) {
  const h = level.width,
    w = h * (level.hex ? Math.sqrt(0.75) : 1)
  const far = 26
  const fog = new T.Fog(0x000000, 14, far)
  const floors = [],
    batches = new Map()
  world.traverse((obj) => {
    if (obj.isInstancedMesh) floors.push({ obj, copies: [] })
    else if (obj.isMesh) {
      const id = obj.geometry.id + ':' + obj.material.id
      if (!batches.has(id)) batches.set(id, { sources: [] })
      batches.get(id).sources.push(obj)
    }
  })
  for (const batch of batches.values()) {
    const { geometry, material } = batch.sources[0]
    batch.mesh = new T.InstancedMesh(
      geometry,
      material,
      batch.sources.length * (Math.ceil((2 * far) / w) + 2) ** 2,
    )
    batch.mesh.frustumCulled = false
    batch.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(batch.mesh)
  }
  const matrix = new T.Matrix4()
  return (camera) => {
    world.visible = false
    world.updateMatrixWorld()
    scene.fog = fog
    camera.far = far
    const { x, z } = camera.position
    // Fog clips in view depth, so allow for the far corners of wide screens.
    const range = far * Math.hypot(1, Math.tan((camera.fov * Math.PI) / 360) * camera.aspect)
    const offsets = []
    for (let i = Math.round((x - range) / w) - 1; i <= Math.round((x + range) / w) + 1; i++)
      for (let j = Math.round((z - range) / h) - 1; j <= Math.round((z + range) / h) + 1; j++) {
        const dx = i * w,
          dz = j * h
        if (Math.abs(dx - x) > range + w / 2 + 1 || Math.abs(dz - z) > range + h / 2 + 1) continue
        offsets.push([dx, dz])
      }
    for (const { obj, copies } of floors) {
      for (const copy of copies) copy.visible = false
      offsets.forEach(([dx, dz], i) => {
        if (!copies[i]) {
          const copy = new T.InstancedMesh(obj.geometry, obj.material, 0)
          copy.instanceMatrix = obj.instanceMatrix
          copy.instanceColor = obj.instanceColor
          copy.count = obj.count
          copies.push(copy)
          scene.add(copy)
        }
        copies[i].visible = true
        copies[i].position.set(dx, 0, dz)
      })
    }
    for (const { mesh, sources } of batches.values()) {
      let count = 0
      for (const obj of sources) {
        let parent = obj
        while (parent !== world && parent.visible) parent = parent.parent
        if (parent !== world) continue
        const m = obj.matrixWorld
        for (const [dx, dz] of offsets) {
          if (Math.abs(m.elements[12] + dx - x) > far || Math.abs(m.elements[14] + dz - z) > far)
            continue
          matrix.copy(m)
          matrix.elements[12] += dx
          matrix.elements[14] += dz
          mesh.setMatrixAt(count++, matrix)
        }
      }
      mesh.count = count
      mesh.instanceMatrix.clearUpdateRanges()
      if (count) mesh.instanceMatrix.addUpdateRange(0, count * 16)
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
