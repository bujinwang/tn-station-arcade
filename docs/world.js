import { buildBay, animateBay, instruments } from './bay-models.js'
import * as T from './vendor/three.module.min.js'
import { buildStation, robot, accents } from './models.js'
import { sky, haze } from './sky.js'
import { sprite } from './software.js'

export function positions(w, h, count) {
  let slim = w < 760,
    area = h - (slim ? 247 : 214),
    top = slim ? 84 : 99
  const u = Math.max(28, Math.min(w / (slim ? 8.85 : 15.75), area / (slim ? 8.35 : 6.23), 155))
  const layout = slim
    ? [
        [0.24, 0.209],
        [0.756, 0.209],
        [0.5, 0.495],
        [0.228, 0.788],
        [0.756, 0.788],
      ]
    : [
        [0.109, 0.562],
        [0.299, 0.285],
        [0.5, 0.626],
        [0.701, 0.285],
        [0.891, 0.562],
      ]
  let pts =
    count === 5
      ? layout
      : count === 4
        ? slim
          ? [
              [0.24, 0.28],
              [0.75, 0.28],
              [0.24, 0.705],
              [0.75, 0.705],
            ]
          : [
              [0.145, 0.556],
              [0.384, 0.369],
              [0.616, 0.595],
              [0.855, 0.405],
            ]
        : count === 3
          ? slim
            ? [
                [0.24, 0.32],
                [0.5, 0.68],
                [0.76, 0.32],
              ]
            : [
                [0.217, 0.435],
                [0.5, 0.604],
                [0.783, 0.435],
              ]
          : slim
            ? [
                [0.38, 0.283],
                [0.62, 0.69],
              ]
            : [
                [0.317, 0.51],
                [0.683, 0.51],
              ]
  return pts.map(([x, y]) => ({ x: w * x, y: top + area * y, u }))
}
function pipeline(c, a, b, t, i) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const pos = (f) => [a.x + dx * f, a.y + dy * f * f * (3 - 2 * f)]
  const beam = c.createLinearGradient(a.x, a.y, b.x, b.y)
  beam.addColorStop(0.1, accents[i])
  beam.addColorStop(0.89, accents[i + 1])
  c.save()
  c.beginPath()
  for (let j = 0; j <= 60; j++) c.lineTo(...pos(j / 60))
  function stroke(width, paint, opacity) {
    c.globalAlpha = opacity
    c.strokeStyle = paint
    c.lineWidth = width
    c.stroke()
  }
  const w = Math.min(1, a.u / 75)
  c.shadowBlur = 13 * w
  c.shadowColor = accents[i]
  stroke(8 * w, beam, 0.37)
  c.shadowBlur = 0
  stroke(11 * w, '#151637', 0.95)
  stroke(8 * w, beam, 0.76)
  stroke(5 * w, '#262453', 0.98)
  c.setLineDash([4, 6])
  c.lineDashOffset = -t * 12
  stroke(2 * w, '#b8baff', 0.96)
  c.setLineDash([])
  for (let k = 0; k < 2; k++) {
    let f = (t * 0.152 + 0.34 * i + k * 0.5) % 1
    let [x, y] = pos(f)
    c.fillStyle = 'white'
    c.shadowBlur = 10
    c.shadowColor = accents[i + 1]
    c.beginPath()
    c.arc(x, y, 3 * w, 0, Math.PI * 2)
    c.fill()
    haze(c, x, y, 14 * w, 14 * w, accents[i + 1], 0.55)
  }
  c.restore()
}
function surface(c, w, h, ratio) {
  c.width = Math.round(w * ratio)
  c.height = Math.round(h * ratio)
  let ctx = c.getContext('2d')
  ctx.scale(ratio, ratio)
  return ctx
}
function shadowTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#03051be6')
  g.addColorStop(0.51, '#03051bbc')
  g.addColorStop(1, '#03051b00')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}
export function createWorld(host, reduce) {
  const [stars, paths, canvas, highlights] = host.querySelectorAll('canvas')
  let renderer, flat, shadow
  try {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    })
    if (gl) renderer = new T.WebGLRenderer({ alpha: true, antialias: true, canvas, context: gl })
  } catch (e) {
    console.warn('Using the software map.', e)
  }
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 6000)
  camera.position.z = 2400
  const sun = new T.DirectionalLight(0xfff6ff, 2.87)
  sun.position.set(-3.9, 3.1, 7.9)
  scene.add(sun)
  const back = new T.DirectionalLight(0xbdacff, 3.4)
  back.position.set(3, 4, -4)
  scene.add(back)
  const bounce = new T.DirectionalLight(0xa4cfff, 1)
  bounce.position.set(6, 1, 4)
  scene.add(bounce)
  scene.add(new T.HemisphereLight(0xeeefff, 0xbab2ff, 1.49))
  const focusLight = new T.PointLight(0xad8bff, 7, 3.8, 1.8)
  const bot = robot()
  bot.rotation.y = -0.33
  const buddy = new T.Group()
  buddy.rotation.x = 0.473
  buddy.add(bot)
  let botSprite = renderer ? null : sprite(bot, 260)
  scene.add(buddy)
  scene.add(focusLight)
  if (renderer) shadow = shadowTexture()
  let mapKey,
    stations = [],
    selected = 2,
    hovered = -1,
    pts = [],
    time = 0,
    w = 0,
    h = 0,
    fx,
    glows,
    visible = true,
    slim = false
  let pointerX = 0,
    pointerY = 0,
    last = 0,
    companion,
    flight
  function resize() {
    companion = null
    flight = null
    w = host.clientWidth
    h = host.clientHeight
    slim = w < 760
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    sky(surface(stars, w, h, dpr), w, h, slim)
    fx = surface(paths, w, h, dpr)
    glows = surface(highlights, w, h, dpr)
    if (renderer) {
      renderer.setPixelRatio(Math.min(1.65, dpr))
      renderer.setSize(w, h, false)
    } else flat = surface(canvas, w, h, dpr)
    camera.left = -w / 2
    camera.right = w / 2
    camera.top = h / 2
    camera.bottom = -h / 2
    camera.updateProjectionMatrix()
    pts = positions(w, h, stations.length)
    stations.forEach(({ label }, i) => {
      let { x, y, u } = pts[i]
      label.style.left = x + 'px'
      label.style.top = y + u * (i === selected ? 1.273 : 1.123) + (slim ? 9 : 13) + 'px'
      label.style.width = u * 2.78 + 'px'
      label.style.height = u * 3.32 + 'px'
    })
    draw(true)
  }
  function update(list, idx, film, mod = film ? 1 : 0) {
    const key = list.map((s) => s.model).join(',') + '/' + mod
    if (key === mapKey) {
      selected = idx
      stations.forEach((s, i) => {
        s.label = host.querySelector('[data-station="' + i + '"]')
      })
      resize()
      return
    }
    mapKey = key
    stations.forEach(({ pivot }) => {
      scene.remove(pivot)
      pivot.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
        if (o.material?.map === shadow && shadow) o.material.dispose()
      })
    })
    selected = idx
    hovered = -1
    stations = list.map(({ model }, i) => {
      let custom = mod ? buildBay(instruments[mod][i], i) : null
      if (custom) animateBay(custom, { reduced: true })
      let station = buildStation(i, model, film, custom)
      let pivot = new T.Group()
      pivot.rotation.x = 0.473
      pivot.add(station.root)
      scene.add(pivot)
      const label = host.querySelector('[data-station="' + i + '"]')
      const entry = { ...station, pivot, label, custom, power: Number(i === idx) }
      if (renderer) {
        let m = new T.Mesh(
          new T.PlaneGeometry(2.2, 1.69),
          new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
        )
        m.rotation.x = -Math.PI / 2
        m.position.y = 0.115
        entry.root.add(m)
      } else {
        entry.marker.visible = false
        entry.image = sprite(entry.root)
      }
      return entry
    })
    resize()
  }
  function choose(i) {
    if (selected !== i && companion && !reduce()) flight = { ...companion, start: time }
    selected = i
    stations.forEach(({ label }, idx) => {
      const { y, u } = pts[idx]
      label.style.top = y + u * (idx === selected ? 1.273 : 1.123) + (slim ? 9 : 13) + 'px'
    })
    draw(true)
  }
  function blit(img, x, y, u) {
    flat.drawImage(img, x - u * 1.8, y - u * 3.6 * 0.635, u * 3.6, u * 3.6)
  }
  function draw(force = false) {
    if (!visible || !stations.length || !fx || (!force && reduce())) return
    const t = reduce() ? 0 : time,
      still = reduce()
    fx.clearRect(0, 0, w, h)
    glows.clearRect(0, 0, w, h)
    flat?.clearRect(0, 0, w, h)
    for (let i = 0; i < pts.length - 1; i++) pipeline(fx, pts[i], pts[i + 1], t, i)
    stations.forEach((s, i) => {
      const a = accents[i],
        hot = i === hovered,
        on = i === selected,
        { x, y, u } = pts[i]
      let target = on ? 1 : hot ? 0.38 : 0
      s.power = still ? target : T.MathUtils.lerp(s.power, target, 0.16)
      const bob = still ? 0 : Math.sin(t * 1.38 + i * 1.21) * u * 0.028,
        yy = y + bob - s.power * u * 0.052
      const size = u * (1 + s.power * (slim ? 0.128 : 0.183))
      const factor = 1 + 0.36 * s.power
      haze(fx, x, yy, size * 2.23, size * 1.85, a, 0.122 * factor)
      haze(fx, x, yy + size * 0.32, size * 1.69, size * 0.815, a, 0.31 * factor)
      haze(fx, x, yy + size * 0.74, size * 1.06, size * (0.44 + 0.13 * s.power), a, 0.29 * factor)
      if (on) {
        const beam = fx.createLinearGradient(x, yy - size * 2.53, x, yy)
        beam.addColorStop(0, a + '00')
        beam.addColorStop(1, a + '42')
        fx.fillStyle = beam
        fx.beginPath()
        fx.moveTo(x - size * 0.96, yy)
        fx.lineTo(x - size * 1.14, yy - size * 2.56)
        fx.lineTo(x + size * 1.14, yy - size * 2.56)
        fx.lineTo(x + size * 0.96, yy)
        fx.fill()
        for (let k = 0; k < 19; k++) {
          const dy = ((t * 0.31 + k * 0.567) % 1) * 2.36
          let px = x + size * Math.sin(k * 188.13) * (0.77 + (k % 5) * 0.099)
          fx.globalAlpha = (1 - dy / 2.36) * 0.84
          fx.fillStyle = k % 3 ? 'white' : a
          fx.fillRect(px, yy - size * dy, 1.63, k % 3 ? 2 : 7)
        }
        fx.globalAlpha = 1
      }
      const px = x - w / 2,
        py = h / 2 - yy
      if (renderer) {
        s.pivot.position.set(px, py, 0)
        s.pivot.scale.setScalar(size)
        s.root.rotation.y = still
          ? 0
          : 0.055 * Math.sin(t * 0.66 + i) + pointerX * 0.12 + (hot ? 0.072 : 0)
        s.pivot.rotation.x = 0.473 + (still ? 0 : pointerY * 0.038)
        s.marker.visible = on || hot
        s.marker.rotation.y = t * 0.36
        s.prop.position.y = !still && on && hot ? 0.035 : 0
        if (s.custom) animateBay(s.custom, { t: t * 0.68, reduced: still })
        if (s.prop.userData.sheet) {
          s.prop.userData.sheet.position.y = 0.352 + 0.073 * Math.sin(t * 2)
          s.prop.userData.scan.position.z = 0.086 + 0.213 * Math.sin(t * 2)
        }
      } else {
        if (on || hot) {
          fx.beginPath()
          fx.ellipse(x, yy, 1.435 * size, 0.655 * size, 0, 0, Math.PI * 2)
          fx.lineWidth = 2
          fx.shadowColor = a
          fx.shadowBlur = 11
          fx.strokeStyle = a
          fx.stroke()
          fx.shadowBlur = 0
        }
        blit(s.image, x, yy, size)
      }
      glows.globalCompositeOperation = 'screen'
      for (let j of [-1, 1])
        haze(glows, x + j * size * 0.93, yy + size * 0.49, size * 0.365, size * 0.129, a, 0.37 * factor)
      haze(glows, x, yy + size * 0.664, size * 0.55, size * 0.143, a, 0.32 * factor)
      if (on) {
        let sgn = x > w * 0.8 ? -1 : 1
        let scale = size * (slim ? 0.608 : 0.758)
        let xx = x + size * sgn * 1.035,
          by = yy - size * (0.586 + 0.073 * Math.sin(t * 2.15))
        if (flight && !still) {
          const t = Math.min(1, (time - flight.start) / 0.43)
          const eased = t * t * (3 - 2 * t)
          xx = T.MathUtils.lerp(flight.x, xx, eased)
          by = T.MathUtils.lerp(flight.y, by, eased) - u * 0.62 * Math.sin(Math.PI * t)
          if (t >= 1) flight = null
        }
        companion = { x: xx, y: by }
        if (renderer) {
          buddy.position.set(xx - w / 2, h / 2 - by, 2.36 * size)
          buddy.scale.setScalar(scale)
          bot.rotation.y = sgn * (-0.376 + Math.sin(t * 0.94) * 0.099)
          focusLight.position.set(px + size * 0.42, py + size * 0.16, size * 1.3)
          focusLight.color.set(a)
          focusLight.intensity = 0.69 * size ** 1.8
          focusLight.distance = 2.9 * size
        } else blit(botSprite, xx, by, scale)
        haze(glows, xx, by + scale * 0.02, scale * 0.152, scale * 0.318, '#64eaff', 0.81)
      }
    })
    renderer?.render(scene, camera)
  }
  function tick(now) {
    requestAnimationFrame(tick)
    if (!visible || now - last < 31 || reduce()) return
    time += Math.min(0.05, (now - last) / 1000)
    last = now
    draw()
  }
  new ResizeObserver(resize).observe(host)
  host.addEventListener('pointermove', (e) => {
    const rect = host.getBoundingClientRect()
    pointerX = (e.clientX - rect.left) / w - 0.5
    pointerY = (e.clientY - rect.top) / h - 0.5
    hovered = Number(e.target.closest('[data-station]')?.dataset.station ?? -1)
  })
  host.addEventListener('pointerleave', () => {
    hovered = -1
    pointerX = pointerY = 0
  })
  requestAnimationFrame(tick)
  return {
    update,
    choose,
    enable(v) {
      visible = v
      if (v) draw(true)
    },
    refresh() {
      draw(true)
    },
  }
}
