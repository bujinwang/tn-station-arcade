// Procedural star field and atmospheric layers, redrawn only on resize.
export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export function haze(c, x, y, w, h, color, power = 1) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, color)
  g.addColorStop(0.46, color + '66')
  g.addColorStop(1, color + '00')
  c.globalAlpha *= power
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
function planet(c, x, y, r, tilt, ring) {
  c.save()
  c.translate(x, y)
  c.rotate(tilt)
  haze(c, 0, 0, r * 1.63, r * 1.63, ring ? '#795acf' : '#6456de', 0.36)
  function bands(t) {
    for (const [rad, width, color] of [
      [1.48, 0.067, '#6350bf'],
      [1.61, 0.13, '#9884f4'],
      [1.72, 0.023, '#f5c2ff'],
      [1.79, 0.039, '#8066d9'],
      [1.94, 0.012, '#9379e6'],
    ]) {
      c.beginPath()
      c.ellipse(0, 0, rad * r, rad * 0.209 * r, 0, t, t + Math.PI)
      c.lineWidth = width * r
      c.strokeStyle = color
      c.stroke()
    }
  }
  if (ring) bands(Math.PI)
  const g = c.createRadialGradient(-0.44 * r, -0.74 * r, 0, 0.265 * r, 0.34 * r, r * 1.46)
  ;(ring
    ? [
        [0, '#ffe2ff'],
        [0.16, '#ba91fa'],
        [0.4, '#7354d3'],
        [0.67, '#453194'],
        [1, '#211d55'],
      ]
    : [
        [0, '#3a3f97'],
        [0.4, '#222566'],
        [0.78, '#171842'],
        [1, '#101132'],
      ]
  ).forEach(([k, v]) => g.addColorStop(k, v))
  c.save()
  c.beginPath()
  c.arc(0, 0, r, 0, Math.PI * 2)
  c.clip()
  c.fillStyle = g
  c.fillRect(-r, -r, 2 * r, 2 * r)
  let rng = random(12)
  for (let j = 0; j < 38; j++) {
    let y = (rng() * 2 - 1) * r
    c.beginPath()
    c.ellipse(0, y - 0.36 * r, r * 1.36, r * 0.39, 0, 0, Math.PI)
    c.lineWidth = (0.003 + rng() ** 3 * 0.13) * r
    c.strokeStyle = j % 2 ? '#d8afff12' : '#3b17681a'
    c.stroke()
  }
  let rim = c.createRadialGradient(0.11 * r, 0.16 * r, 0.72 * r, 0.11 * r, 0.16 * r, 1.21 * r)
  rim.addColorStop(0, '#b4b6ff00')
  rim.addColorStop(0.76, '#967dff16')
  rim.addColorStop(0.91, '#9872ff85')
  rim.addColorStop(1, '#e3beff')
  c.fillStyle = rim
  c.fillRect(-r, -r, 2 * r, 2 * r)
  c.restore()
  if (ring) bands(0)
  c.restore()
}
export function sky(c, w, h, small) {
  let rng = random(312),
    pw = Math.max(200, Math.ceil(w / 2.45)),
    ph = Math.ceil(h / 2.45)
  let temp = document.createElement('canvas')
  temp.width = pw
  temp.height = ph
  const ctx = temp.getContext('2d'),
    pixels = ctx.createImageData(pw, ph),
    grid = Float32Array.from({ length: 65536 }, rng)
  function noise(x, y) {
    let ix = Math.floor(x),
      iy = Math.floor(y),
      u = x - ix,
      v = y - iy
    u *= u * (3 - 2 * u)
    v *= v * (3 - 2 * v)
    let i = (ix + iy * 256) & 65535
    return (
      (grid[i] * (1 - u) + grid[(i + 1) & 65535] * u) * (1 - v) +
      (grid[(i + 256) & 65535] * (1 - u) + grid[(i + 257) & 65535] * u) * v
    )
  }
  for (let j = 0; j < ph; j++) {
    for (let i = 0; i < pw; i++) {
      let x = i / pw,
        y = j / ph,
        a = 0,
        b = 0
      for (let n = 1; n < 80; n *= 2) {
        a += noise(3 * x * n + 3, 3 * y * n + 5) / n ** 0.77
        b += noise(5 * x * n + 11, 5 * y * n + 2) / n ** 0.8
      }
      let density = Math.exp(-((y - 0.85 + x * 0.64 + 0.27 * (b - 1)) ** 2) * 14)
      const fog = (0.08 + 0.8 * density) * Math.pow(0.63 * a + 0.28 * b, 3)
      let blue = Math.exp(-((x - 0.2) ** 2 + (y - 0.55) ** 2) * 9),
        mag = Math.exp(-((x - 0.76) ** 2 + (y - 0.51) ** 2) * 8)
      let z = 4 * (j * pw + i)
      pixels.data[z] = 10 + 9 * blue + 17 * mag + fog * (16 + mag * 12)
      pixels.data[z + 1] = 12 + 13 * blue + 6 * mag + fog * 12
      pixels.data[z + 2] = 35 + 31 * blue + 26 * mag + fog * 48
      pixels.data[z + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
  c.drawImage(temp, 0, 0, w, h)
  for (let j = 0; j < w * h * 0.00135; j++) {
    const x = rng() * w,
      y = rng() * h,
      r = 0.32 + Math.pow(rng(), 6) * 1.2
    const color = ['#dacdfa', '#a9baff', '#e8edff', '#a78afa', '#ffdcfd'][j % 5]
    if (r > 1.18) haze(c, x, y, r * 4, r * 4, color, 0.35)
    c.globalAlpha = 0.21 + rng() * 0.75
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
    if (rng() > 0.986) {
      let s = 2 + rng() * 4
      c.beginPath()
      c.moveTo(x - s, y)
      c.quadraticCurveTo(x - 0.4, y - 0.4, x, y - s * 1.35)
      c.quadraticCurveTo(x + 0.4, y - 0.4, x + s, y)
      c.quadraticCurveTo(x + 0.4, y + 0.4, x, y + s * 1.35)
      c.quadraticCurveTo(x - 0.4, y + 0.4, x - s, y)
      c.fill()
    }
  }
  c.globalAlpha = 1
  let scale = Math.min(w / 1390, h / 790)
  c.save()
  c.globalAlpha = 0.83
  planet(c, w * 0.885, h * 0.245, scale * 42, -0.344, true)
  c.restore()
  c.save()
  c.globalAlpha = 0.69
  planet(c, -0.061 * w, 1.035 * h, scale * 243, 0.96, false)
  c.restore()
  for (let [x, y, r] of [
    [0.066, 0.28, 13],
    [0.107, 0.315, 6],
    [0.92, 0.77, 22],
    [0.894, 0.813, 7],
    [0.675, 0.09, 7],
    [0.218, 0.73, 9],
    [0.42, 0.13, 4],
    [0.975, 0.73, 5],
  ]) {
    x *= w
    y *= h
    r *= scale
    c.save()
    c.translate(x, y)
    c.rotate(r)
    for (let k = 0; k < 7; k++) {
      c.fillStyle = ['#413e77', '#302c59', '#272652', '#242344', '#393971', '#535687', '#63669f'][k]
      c.beginPath()
      c.moveTo(-r * 0.18, r * 0.23)
      for (let d of [k, k + 1])
        c.lineTo(Math.cos((d * Math.PI * 2) / 7) * r, Math.sin((d * Math.PI * 2) / 7) * r * 0.82)
      c.closePath()
      c.fill()
    }
    c.restore()
  }
  if (!small) {
    for (let [x, y, size] of [
      [0.445, 0.11, 104],
      [0.973, 0.343, 76],
      [0.354, 0.719, 58],
      [0.153, 0.179, 72],
    ]) {
      c.save()
      c.translate(x * w, y * h)
      c.rotate(-0.422)
      let g = c.createLinearGradient(-size, 0, size / 8, 0)
      g.addColorStop(0, '#7c88ff00')
      g.addColorStop(1, '#baaaff88')
      c.fillStyle = g
      c.fillRect(-size, 0, size, 1.14)
      haze(c, 0, 0, 3, 3, '#f5f1ff', 0.74)
      c.restore()
    }
  }
  let dim = c.createLinearGradient(0, h * 0.76, 0, h)
  dim.addColorStop(0, '#07081a00')
  dim.addColorStop(1, '#090a1a8a')
  c.fillStyle = dim
  c.fillRect(0, 0, w, h)
}
