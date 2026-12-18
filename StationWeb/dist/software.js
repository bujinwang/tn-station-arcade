import * as T from './vendor/three.module.min.js'
// For computers without WebGL 2, rasterize the same Three meshes once per workspace.
// An orthographic depth buffer keeps the small details (labels, rims, paper) intact.
export function sprite(root, size = 520) {
  let c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d'),
    pixels = ctx.createImageData(size, size)
  let zBuf = new Float32Array(size * size)
  zBuf.fill(-Infinity)
  const tilt = new T.Matrix4().makeRotationX(0.473)
  const p = new T.Vector3(),
    n = new T.Vector3(),
    norm = new T.Matrix3(),
    mv = new T.Matrix4()
  const unit = size / 3.6
  root.updateMatrixWorld(true)
  const gamma = Float32Array.from({ length: 2049 }, (_, i) => 255 * (i / 2048) ** 0.455)
  root.traverseVisible((o) => {
    if (!o.isMesh) return
    const { position, normal } = o.geometry.attributes,
      index = o.geometry.index?.array,
      m = o.material
    const v = new Float32Array(position.count * 6)
    mv.multiplyMatrices(tilt, o.matrixWorld)
    norm.getNormalMatrix(mv)
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(mv)
      n.fromBufferAttribute(normal, i).applyNormalMatrix(norm)
      let offset = i * 6
      v[offset] = size / 2 + p.x * unit
      v[offset + 1] = size * 0.635 - p.y * unit
      v[offset + 2] = p.z
      let d = Math.max(0, n.z * 0.864 + n.y * 0.295 - n.x * 0.403)
      let rim = Math.max(0, n.x * 0.81 + n.y * 0.48 - n.z * 0.36)
      let spec = 0.31 * Math.max(0, -0.34 * n.x + 0.35 * n.y + 0.873 * n.z) ** 28 + 0.4 * rim ** 4
      const ambient = 0.41 + 0.21 * n.y + 0.81 * d
      let k = offset + 3
      for (const channel of ['r', 'g', 'b']) {
        let value =
          m.color[channel] *
            (ambient + (channel === 'b' ? 0.21 : 0) + rim * (channel === 'b' ? 0.75 : 0.27)) +
          spec +
          m.emissive[channel] * m.emissiveIntensity
        v[k++] = gamma[Math.min(2048, Math.round(value * 2048))]
      }
    }
    let length = index?.length || position.count
    for (let k = 0; k < length; k += 3) {
      let a = index ? index[k] * 6 : k * 6,
        b = index ? index[k + 1] * 6 : a + 6,
        d = index ? index[k + 2] * 6 : a + 12
      let x = v[a],
        y = v[a + 1],
        u = v[b],
        l = v[b + 1],
        s = v[d],
        t = v[d + 1]
      let det = (l - t) * (x - s) + (s - u) * (y - t)
      if (det >= -1e-6) continue
      let x1 = Math.max(0, Math.ceil(Math.min(x, u, s))),
        x2 = Math.min(size - 1, Math.max(x, u, s))
      let y1 = Math.max(0, Math.ceil(Math.min(y, l, t))),
        y2 = Math.min(size - 1, Math.max(y, l, t))
      for (let j = y1; j <= y2; j++)
        for (let i = x1; i <= x2; i++) {
          let A = ((l - t) * (i - s) + (s - u) * (j - t)) / det,
            B = ((t - y) * (i - s) + (x - s) * (j - t)) / det,
            C = 1 - A - B
          if (Math.min(A, B, C) < -0.00001) continue
          let z = A * v[a + 2] + B * v[b + 2] + C * v[d + 2],
            q = j * size + i
          if (z < zBuf[q]) continue
          zBuf[q] = z
          for (let f = 0; f < 3; f++)
            pixels.data[q * 4 + f] = A * v[a + 3 + f] + B * v[b + 3 + f] + C * v[d + 3 + f]
          pixels.data[q * 4 + 3] = 255
        }
    }
  })
  ctx.putImageData(pixels, 0, 0)
  return c
}
