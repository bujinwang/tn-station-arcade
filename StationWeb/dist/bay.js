import * as T from './vendor/three.module.min.js'
import { accents, robot } from './models.js'
import { buildBay, animateBay, instruments, menuModels } from './bay-models.js'
import { sprite } from './software.js'
import { haze } from './sky.js'
const tau = 2 * Math.PI
const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(x, max))
export function bayInfo(title, state, content) {
  const menu = menuModels[title]
  const model = menu || instruments[state.module][state.station]
  const result = model === 'reward' || title === 'Rework requested'
  const index = menu
    ? {
        pilot: 2,
        gyro: 3,
        clock: 2,
        bars: 0,
        reward: 1,
        gamepad: 2,
        alarm: 4,
        crate: 0,
        world: 3,
        folders: 1,
      }[menu]
    : state.station
  let phase = result ? 2 : content.includes('id="item"') ? 0 : 1
  return { model, index, menu, result, phase, accent: accents[index] }
}
export function layout(w, h) {
  const unit = Math.min(w / 4.22, h / 3.76)
  return { x: w * 0.5, y: h * 0.644, u: unit }
}
function elliptic(ctx, x, y, rx, ry, start, end, width, color, opacity) {
  ctx.globalAlpha = opacity
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, start, end)
  ctx.stroke()
}
function line(ctx, coords, color, width = 1, opacity = 0.5) {
  ctx.globalAlpha = opacity
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  coords.forEach(([px, py]) => ctx.lineTo(px, py))
  ctx.stroke()
}
// A rear projection layer carries the measuring rings and perspective floor.
// The front layer contains the scan beam, light spill and interaction feedback.
export function paintRear(ctx, w, h, anim, tint) {
  const { u, x, y } = layout(w, h),
    { t, progress, scan } = anim
  ctx.clearRect(0, 0, w, h)
  ctx.save()
  haze(ctx, x, y - 0.6 * u, 2.35 * u, 2.42 * u, tint, 0.183)
  haze(ctx, x, y + 0.43 * u, 2.02 * u, 0.846 * u, tint, 0.38)
  let top = y - u * 0.11,
    bottom = y + 1.26 * u
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let j = -12; j <= 12; j++) {
    line(
      ctx,
      [
        [x + j * u * 0.143, top],
        [x + j * u * 0.398, bottom],
      ],
      tint,
      0.75,
      0.135,
    )
  }
  for (let j = 0; j < 14; j++) {
    const k = (j + ((t * 0.42) % 1)) / 14
    let py = top + (bottom - top) * k ** 1.75
    line(
      ctx,
      [
        [0, py],
        [w, py],
      ],
      tint,
      0.76,
      0.132,
    )
  }
  const cy = y - u * 0.497
  elliptic(ctx, x, cy, u * 1.48, u * 1.48, 0, tau, 1, tint, 0.19)
  elliptic(ctx, x, cy, u * 1.32, u * 1.32, 0, tau, 1, tint, 0.138)
  for (let i = 0; i < 108; i++) {
    let a = t * 0.048 + (i * tau) / 108
    elliptic(
      ctx,
      x,
      cy,
      u * 1.407,
      u * 1.407,
      a,
      a + 0.012,
      i % 9 === 0 ? 6 : 2,
      tint,
      i % 9 === 0 ? 0.73 : 0.31,
    )
  }
  for (let j = 0; j < 3; j++) {
    let a = (j * tau) / 3 - t * 0.118
    elliptic(ctx, x, cy, u * 1.49, u * 1.49, a, a + 0.32, 2, tint, 0.51)
    haze(ctx, x + u * 1.49 * Math.cos(a), cy + u * 1.49 * Math.sin(a), 8, 8, tint)
  }
  for (let j = 0; j < 45; j++) {
    const k = (t * 0.141 + j * 0.618) % 1,
      xx = x + u * (Math.sin(j * 295) * 1.53),
      yy = y - u * 2.456 * k
    ctx.fillStyle = j % 3 ? '#befbff' : tint
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.61
    ctx.fillRect(xx, yy, 1.6, j % 6 === 0 ? u * 0.065 : 1.6)
  }
  ctx.restore()
  const b = ctx.createLinearGradient(0, y - 2.13 * u, 0, y)
  b.addColorStop(0, tint + '00')
  b.addColorStop(1, tint + (scan ? '52' : '21'))
  ctx.fillStyle = b
  ctx.fillRect(x - u * 1.11, y - u * 2.42, u * 2.22, u * 2.42)
  for (let i = 0; i < 4; i++) {
    const r = u * (1.46 + i * 0.11)
    elliptic(ctx, x, y + 0.052 * u, r, r * 0.459, 0, tau, i ? 1 : 1.6, tint, i ? 0.245 : 0.61)
  }
  for (let j = 0; j < 6; j++) {
    let a = t * 0.277 + (j * tau) / 6,
      r = 1.578 * u
    elliptic(ctx, x, y + 0.052 * u, r, r * 0.459, a, a + 0.486, 0.022 * u, tint, 0.8)
    ctx.globalAlpha = 1
    haze(ctx, x + r * Math.cos(a), y + 0.052 * u + r * 0.459 * Math.sin(a), 0.066 * u, 0.066 * u, tint)
  }
  for (let i = 0; i < 20; i++) {
    const a = 0.761 + i * 0.081
    elliptic(
      ctx,
      x,
      y + 0.052 * u,
      u * 1.77,
      u * 0.82,
      a,
      a + 0.051,
      0.042 * u,
      i < progress * 20 ? '#9affed' : tint,
      i < progress * 20 ? 0.99 : 0.27,
    )
  }
  for (let sign of [-1, 1]) {
    let px = x + sign * 1.79 * u,
      py = y - 0.81 * u
    line(
      ctx,
      [
        [px, py - 0.265 * u],
        [px, py + 0.265 * u],
      ],
      tint,
      1,
      0.68,
    )
    for (let j = -3; j <= 3; j++) {
      let q = py + j * 0.088 * u
      line(
        ctx,
        [
          [px, q],
          [px - sign * (j ? u * 0.044 : u * 0.113), q],
        ],
        tint,
        j ? 0.86 : 1.93,
        0.71,
      )
    }
  }
  ctx.globalCompositeOperation = 'destination-in'
  ctx.globalAlpha = 1
  for (let fade of [ctx.createLinearGradient(0, 0, w, 0), ctx.createLinearGradient(0, 0, 0, h)]) {
    fade.addColorStop(0, '#00000000')
    fade.addColorStop(0.085, '#000000')
    fade.addColorStop(0.915, '#000000')
    fade.addColorStop(1, '#00000000')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, w, h)
  }
  ctx.restore()
}
export function paintFront(ctx, w, h, anim, tint) {
  let { u, x, y } = layout(w, h)
  const { scan, pulse, result, t, alert } = anim
  ctx.clearRect(0, 0, w, h)
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  for (let side of [-1, 1]) {
    haze(ctx, x + side * u * 0.99, y + u * 0.467, u * 0.371, u * 0.137, tint, 0.53)
    haze(ctx, x + side * u * 0.907, y + u * 0.47, u * 0.121, u * 0.081, '#ecfaff', 0.29)
  }
  haze(ctx, x, y + u * 0.671, u * 0.676, u * 0.141, tint, 0.52)
  if (pulse > 0) {
    let r = u * (1.24 + 0.715 * (1 - pulse))
    elliptic(ctx, x, y, r, r * 0.455, 0, tau, 2.65, alert ? '#ff9bad' : '#97fff6', pulse)
  }
  if (scan) {
    let by = y + u * (0.192 - 1.8 * scan)
    const grad = ctx.createLinearGradient(x - u, by, x + u, by)
    grad.addColorStop(0, '#62fff000')
    grad.addColorStop(0.24, '#64ffffbb')
    grad.addColorStop(0.5, '#ffffff')
    grad.addColorStop(0.78, '#52ffffcc')
    grad.addColorStop(1, '#62fff000')
    ctx.shadowBlur = 14
    ctx.shadowColor = '#41ffe9'
    line(
      ctx,
      [
        [x - u, by],
        [x + u, by],
      ],
      grad,
      3,
      1,
    )
    haze(ctx, x, by, u * 1.15, 0.12 * u, '#65f8ff', 0.58)
  }
  if (result) {
    for (let i = 0; i < 18; i++) {
      const a = i * 9.91 + t * 0.177,
        r = u * (1.077 + 0.38 * Math.sin(i)),
        px = x + Math.cos(a) * r,
        py = y - 0.945 * u + Math.sin(a) * r
      let v = u * (0.019 + 0.029 * (0.5 + 0.5 * Math.sin(i + t * 2)))
      line(
        ctx,
        [
          [px - v, py],
          [px + v, py],
        ],
        '#ffdd85',
        2,
        0.97,
      )
      line(
        ctx,
        [
          [px, py - v],
          [px, py + v],
        ],
        '#fff5bb',
        2,
        0.97,
      )
      haze(ctx, px, py, v * 2, v * 2, '#ffbc4c', 0.56)
    }
  }
  ctx.restore()
}
function setSurface(canvas, w, h, dpr) {
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  const ctx = canvas.getContext('2d')
  ctx.scale(dpr, dpr)
  return ctx
}
// One persistent Three context for the whole shift. Within a station only the state changes.
export function createBay(host, reduced) {
  const [back, device, front] = host.querySelectorAll('canvas')
  let renderer = null
  try {
    const gl = device.getContext('webgl2', {
      antialias: true,
      alpha: true,
      powerPreference: 'low-power',
    })
    if (gl) renderer = new T.WebGLRenderer({ canvas: device, context: gl, alpha: true, antialias: true })
  } catch {}
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 40)
  camera.position.z = 10
  const rig = new T.Group()
  rig.rotation.x = 0.473
  scene.add(rig)
  const main = new T.DirectionalLight(0xfff3e9, 2.96)
  main.position.set(-4, 3, 7)
  const backlight = new T.DirectionalLight(0xbcb3ff, 3.87)
  backlight.position.set(3, 6, -4)
  const glint = new T.DirectionalLight(0x8cddff, 1.07)
  glint.position.set(4, 1, 3)
  const pulseLight = new T.PointLight(0xd4ecff, 1, 5, 1.8)
  pulseLight.position.set(0.674, 0.39, 1.452)
  scene.add(main, backlight, glint, pulseLight, new T.HemisphereLight(0xeeeaff, 0xb6acff, 1.48))
  const guide = robot(),
    bot = new T.Group()
  bot.add(guide)
  bot.rotation.x = 0.473
  scene.add(bot)
  let model = null,
    opts,
    active = false,
    w = 0,
    h = 0,
    ctx,
    fctx,
    soft,
    im,
    assistant,
    dirty = true
  let last = 0,
    time = 0,
    enterAt = 0,
    signalAt = -5,
    turnAt = -5,
    scanAt = -5,
    angle = 0,
    goal = 0,
    progress = 0,
    control = 0,
    orientation = 0,
    alert = false,
    grip = null
  function resize() {
    if (!active) return
    const width = host.clientWidth,
      height = host.clientHeight
    if (!width || !height) return
    if (w !== width || h !== height) {
      w = width
      h = height
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      ctx = setSurface(back, w, h, dpr)
      fctx = setSurface(front, w, h, dpr)
      if (renderer) {
        renderer.setPixelRatio(dpr)
        renderer.setSize(w, h, false)
        const { x, y, u } = layout(w, h)
        Object.assign(camera, { left: -x / u, right: (w - x) / u, top: y / u, bottom: (y - h) / u })
        camera.updateProjectionMatrix()
      } else soft = setSurface(device, w, h, dpr)
      dirty = true
    }
    draw()
  }
  function draw() {
    if (!active || !w || !model) return
    const still = reduced(),
      t = still ? 0 : time
    let pulse = still ? 0 : clamp(1 - (time - signalAt) * 1.82),
      turn = still ? 0 : clamp(1 - (time - turnAt) * 2.048) ** 2
    let scan = still || time - scanAt > 0.5 ? 0 : clamp((time - scanAt) * 2)
    let reveal = still ? 1 : 1 - clamp(1 - (time - enterAt) * 2.05) ** 3
    angle = still ? goal : T.MathUtils.lerp(angle, goal, 0.195)
    if (Math.abs(angle - goal) < 0.001) angle = goal
    const spin = angle - 0.81 * (1 - reveal)
    const anim = {
      t,
      spin,
      pulse,
      turn,
      scan,
      progress,
      control,
      orientation,
      reduced: still,
      result: model.kind === 'reward',
      alert,
    }
    animateBay(model, anim)
    const tint = alert && pulse ? '#ff90a1' : opts.accent
    paintRear(ctx, w, h, anim, tint)
    const { x, y, u } = layout(w, h),
      sz = 0.78 + 0.22 * reveal
    const gen = model.kind !== 'pilot' && model.kind !== 'reward'
    const bx = 1.183 + 0.034 * Math.cos(t * 1.14),
      by = 0.779 + 0.085 * Math.sin(t * 2.2) + pulse * 0.225
    if (renderer) {
      rig.scale.setScalar(sz)
      bot.visible = gen
      bot.position.set(bx, by, 1.38)
      bot.scale.setScalar(0.477)
      guide.rotation.y = -0.525 + 0.127 * Math.sin(t * 1.25)
      bot.rotation.z = 0.053 * Math.sin(t * 1.36)
      pulseLight.color.set(scan ? '#41fefe' : tint)
      pulseLight.intensity = 0.76 + 1.5 * pulse + (scan ? 1 : 0)
      renderer.render(scene, camera)
    } else {
      // Redraw the mesh when an input changes it. Ambient effects remain independent.
      if (dirty || !im) {
        animateBay(model, { t: 0.22, progress, spin: goal, orientation, control, reduced: true })
        im = sprite(model.root, Math.max(390, Math.min(810, Math.ceil(u * 5.1))))
        if (!assistant) {
          guide.rotation.y = -0.5
          assistant = sprite(guide, 305)
        }
        dirty = false
      }
      soft.clearRect(0, 0, w, h)
      const unit = u * sz * (1 + 0.034 * pulse)
      soft.drawImage(im, x - unit * 1.8, y - unit * 2.286, 3.6 * unit, 3.6 * unit)
      if (gen)
        soft.drawImage(assistant, x + u * bx - 0.859 * u, y - by * u - 1.09 * u, 1.717 * u, 1.717 * u)
    }
    paintFront(fctx, w, h, anim, tint)
  }
  function loop(now) {
    if (!active) return
    frame = requestAnimationFrame(loop)
    if (now - last < 31) return
    time += Math.min(0.065, (now - last) / 1000)
    last = now
    if (!reduced()) draw()
  }
  function rotate(v) {
    goal += v
    dirty = true
    draw()
  }
  host.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    grip = e.clientX
    host.setPointerCapture?.(e.pointerId)
    host.classList.add('dragging')
  })
  host.addEventListener('pointermove', (e) => {
    if (grip === null) return
    let d = e.clientX - grip
    if (renderer || Math.abs(d) > 9) {
      rotate(d * 0.012)
      grip = e.clientX
    }
  })
  function release() {
    grip = null
    host.classList.remove('dragging')
  }
  host.addEventListener('lostpointercapture', release)
  host.addEventListener('pointerup', release)
  host.addEventListener('pointercancel', release)
  host.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      rotate(e.key === 'ArrowLeft' ? -0.38 : 0.38)
      e.preventDefault()
    }
    if (e.key === 'Home') {
      rotate(-goal)
      e.preventDefault()
    }
  })
  host.addEventListener('dblclick', () => rotate(-goal))
  new ResizeObserver(resize).observe(host)
  let frame
  function stop() {
    active = false
    release()
    if (frame !== undefined) cancelAnimationFrame(frame)
  }
  function show(info, value = 0, rot = 0) {
    const changed = !model || model.kind !== info.model || model.index !== info.index
    if (changed) {
      if (model) {
        rig.remove(model.root)
        model.root.traverse((o) => o.geometry?.dispose())
      }
      model = buildBay(info.model, info.index)
      rig.add(model.root)
      enterAt = time
      angle = goal = 0
    }
    if (!active) {
      enterAt = time
      active = true
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    if (info.model === 'reward' || (!changed && info.phase === 1)) turnAt = time
    opts = info
    progress = value
    orientation = rot
    alert = false
    scanAt = -5
    signalAt = -5
    dirty = true
    resize()
  }
  function signal(name, v, which = 0) {
    if (!active) return
    control = which
    if (typeof v === 'number') progress = clamp(v)
    alert = name === 'error'
    signalAt = time
    if (name === 'scan') scanAt = time
    if (name === 'turn') turnAt = time
    dirty = true
    draw()
  }
  return { show, stop, signal, rotate, refresh: resize }
}
