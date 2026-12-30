import * as T from 'three'

// A tile carries its own reveal fraction and endpoint flag. Calculate the
// reflected sky in world space so each periodic copy catches its own highlight.
export function reflectiveFloor(batch) {
  const path = new T.InstancedBufferAttribute(new Float32Array(batch.count * 2), 2)
  batch.geometry.setAttribute('lane', path)
  batch.material.onBeforeCompile = (shader) => {
    shader.vertexShader = `
      attribute vec2 lane;
      varying vec2 vLane;
      varying vec3 vEye;
    ` + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      vLane = lane;
      vEye = cameraPosition - (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
    `)
    shader.fragmentShader = `
      varying vec2 vLane;
      varying vec3 vEye;
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      if (vLane.x > 0.0) {
        vec3 ray = reflect(-normalize(vEye), vec3(0., 1., 0.));
        float band = abs(ray.y) + ray.x * 0.24 - ray.z * 0.13;
        float shine = 1.0 - smoothstep(0.015, 0.16, abs(band - 0.62));
        float edge = pow(1.0 - abs(ray.y), 3.0);
        vec3 blue = mix(vec3(0.003,0.029,0.48), vec3(0.07,0.26,1.), vLane.y);
        vec3 sky = vec3(0.23,0.51,1.0) * (shine * 0.65 + edge * 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, blue + sky, vLane.x);
      }
    `)
  }
  return path
}

// A lane is playable as soon as it opens. Only the visual wave is staggered.
export function pathWave(game) {
  const starts = new Map()
  let revision
  return (time) => {
    if (revision === game.evolution.revision) return starts
    revision = game.evolution.revision
    for (const k of starts.keys()) if (!game.lanes.has(k)) starts.delete(k)
    for (const { keys } of game.evolution.active) {
      const delay = Math.min(0.041, 0.48 / keys.length)
      keys.forEach((k, i) => {
        if (!starts.has(k)) starts.set(k, time + i * delay)
      })
    }
    return starts
  }
}
