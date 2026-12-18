import * as T from './vendor/three.module.min.js'
import { accents, box, group, mat, white, ink } from './models.js'
import { buildBay, instruments } from './bay-models.js'
import { sprite } from './software.js'
import QRCode from './vendor/qr.js'

// Small objects share the station's Three.js materials and depth-buffer renderer.
// Bake poses on demand. A selector never needs its own WebGL context.
const stamps = new Map()
const ice = '#69e7ff',
  mint = '#55ffcd',
  gold = '#ffcc65',
  violet = '#c3a2ff'
const colors = {
  archive: ice,
  cargo: violet,
  folder: gold,
  reel: gold,
  alarm: '#ff8c9e',
  terminal: mint,
  keypad: mint,
  scanner: ice,
  camera: ice,
  drive: mint,
  shield: mint,
  verify: ice,
}
function object(kind, pose) {
  const root = new T.Group(),
    g = group(root)
  const light = mat(ice, 0.8)
  g.rotation.y = -0.48
  if (kind === 'archive') {
    for (const side of [-1, 1]) {
      box(g, '#4469c7', 0.6, 1.45, 1.1, side * 0.71, 0.72, 0, 0.07)
      for (let i = 0; i < 3; i++) box(g, light, 0.33, 0.09, 0.04, side * 0.793, 0.64 + i * 0.27, 0.555)
    }
    box(g, '#152e7c', 1.15, 1.96, 1.33, 0, 1, 0, 0.08)
    for (const k of [0, 1]) box(g, '#7ecaff', 1.27, 0.16, 1.4, 0, 1.91 + k * 0.17, 0, 0.055)
    for (let i = 0; i < 3; i++)
      for (let k = -1; k < 2; k++) box(g, light, 0.18, 0.15, 0.07, k * 0.277, 0.93 + i * 0.29, 0.67)
    box(g, '#94ccff', 0.57, 0.65, 0.04, 0, 0.33, 0.667)
    box(g, ink, 0.41, 0.56, 0.055, 0, 0.29, 0.69)
    box(g, '#76bcff', 2.37, 0.17, 1.68, 0, 0.05, 0, 0.062)
    box(g, '#2967ca', 2.52, 0.16, 1.88, 0, -0.115, 0, 0.065)
  } else if (kind === 'cargo') {
    box(g, '#6325d7', 1.94, 1.5, 1.7, 0, 0.81, 0, 0.16)
    box(g, '#a075ff', 2.14, 0.39, 1.85, 0, 1.56, 0, 0.1)
    box(g, '#391b81', 2.03, 0.083, 1.78, 0, 1.35, 0)
    for (const i of [-1, 1]) {
      box(g, '#cfb9ff', 0.21, 1.72, 1.825, 0.727 * i, 0.866, 0, 0.05)
      box(g, '#eadbff', 0.23, 0.064, 1.82, 0.727 * i, 1.767, 0, 0.022)
      box(g, '#271861', 0.32, 0.26, 0.115, 0.73 * i, 1.32, 0.944, 0.05)
      box(g, light, 0.19, 0.064, 0.06, 0.73 * i, 1.32, 0.994)
      for (let j = 0; j < 3; j++) box(g, '#331968', 0.054, 0.089, 1.1, i * 0.978, 0.53 + j * 0.184, 0)
    }
    box(g, white, 0.91, 0.55, 0.11, 0, 0.765, 0.857, 0.04)
    for (let j = 0; j < 8; j++)
      box(g, ink, j % 3 ? 0.04 : 0.08, 0.31, 0.03, (j - 3.5) * 0.088, 0.78, 0.922, 0.005)
  } else if (kind === 'folder') {
    g.rotation.set(-0.18, -0.41, 0.05)
    box(g, '#e87916', 2.52, 1.64, 0.17, 0, 0.87, -0.42, 0.08)
    box(g, '#ffae14', 1.15, 0.49, 0.17, -0.673, 1.698, -0.42, 0.069)
    box(g, '#ffa136', 2.42, 0.245, 0.94, 0, 0.131, 0, 0.093)
    for (let j = 0; j < 3; j++) {
      let page = group(g, 0.04 * j, 1 - j * 0.051, -0.24 + j * 0.216)
      page.rotation.set(0.04 + j * 0.073, 0, 0.093 - j * 0.075)
      box(page, ['#80c8ff', '#f5f8ff', '#d8ecff'][j], 2.14, 1.55, 0.108, 0, 0, 0, 0.051)
      for (let k = 0; k < 3; k++) box(page, '#7291c4', 1.66, 0.046, 0.03, 0, 0.63 - k * 0.172, 0.055)
    }
    const front = group(g, 0, 0.699, 0.578)
    front.rotation.x = 0.308
    box(front, '#ffb01c', 2.58, 1.34, 0.206, 0, 0, 0, 0.096)
    box(front, '#ffdf70', 2.49, 0.121, 0.18, 0, 0.598, 0.025, 0.054)
    box(front, '#ffedbd', 0.9, 0.243, 0.07, -0.601, 0.231, 0.104, 0.033)
    for (const k of [-1, 0, 1])
      box(front, '#dd7310', 0.08, 0.28, 0.06, 0.853 + k * 0.162, -0.333, 0.107, 0.02).rotation.z = -0.39
  } else {
    const model = buildBay(kind, kind === 'reel' ? 1 : 3)
    g.rotation.y = 0
    g.add(model.prop)
  }
  // Fit even the tall or narrow objects to the same circular socket.
  root.rotation.y = pose * 0.38
  const bounds = new T.Box3().setFromObject(root, true)
  const center = bounds.getCenter(new T.Vector3())
  const span = bounds.getSize(new T.Vector3())
  const scale = 2.97 / Math.max(span.x, span.y + 0.35 * span.z)
  root.scale.setScalar(scale)
  root.position.copy(center).multiplyScalar(-scale)
  root.position.y += 0.54
  return root
}
function stamp(kind, pose = 0) {
  const key = kind + pose
  if (!stamps.has(key)) stamps.set(key, sprite(object(kind, pose), 224))
  return stamps.get(key)
}
export function qrMatrix(value) {
  const qr = new QRCode(-1, 0)
  qr.addData(value)
  qr.make()
  return qr.modules
}
function path(ctx, x, y, w, h, d = 9) {
  ctx.beginPath()
  ctx.moveTo(x + d, y)
  ctx.lineTo(x + w - d, y)
  ctx.lineTo(x + w, y + d)
  ctx.lineTo(x + w, y + h - d)
  ctx.lineTo(x + w - d, y + h)
  ctx.lineTo(x + d, y + h)
  ctx.lineTo(x, y + h - d)
  ctx.lineTo(x, y + d)
  ctx.closePath()
}
function fill(ctx, x, y, w, h, d, bg, edge) {
  path(ctx, x, y, w, h, d)
  ctx.fillStyle = bg
  ctx.fill()
  if (edge) {
    ctx.strokeStyle = edge
    ctx.lineWidth = 1
    ctx.stroke()
  }
}
function grad(ctx, h, ...colors) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
  return g
}
function line(ctx, p, color, width = 1) {
  ctx.beginPath()
  for (const [x, y] of p) ctx.lineTo(x, y)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}
function glow(ctx, x, y, r, col) {
  let g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, col + '66')
  g.addColorStop(1, col + '00')
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function text(ctx, txt, x, y, size, c, weight = 700, max = 1000, font = 'Arial', align = 'left') {
  ctx.fillStyle = c
  ctx.textBaseline = 'middle'
  ctx.textAlign = align
  ctx.font = weight + ' ' + size + 'px "' + font + '", sans-serif'
  ctx.fillText(txt, x, y, Math.max(1, max))
}
function lamp(ctx, x, y, w, h, c) {
  ctx.save()
  ctx.shadowBlur = 8
  ctx.shadowColor = c
  fill(ctx, x, y, w, h, Math.min(2, h / 2), c)
  ctx.restore()
}
function plate(ctx, w, h, accent, lit = false, selected = false) {
  const d = Math.min(13, h * 0.2)
  fill(ctx, 1, 4, w - 2, h - 5, d, '#050920', '#04061b')
  fill(ctx, 2, 3, w - 4, h - 7, d, lit ? '#09878f' : '#212b56', lit ? '#2ef4e4' : '#46577f')
  fill(
    ctx,
    2,
    1.5,
    w - 4,
    h - 9,
    d,
    lit
      ? grad(ctx, h, '#d1fff6', '#55fce5', '#11ccb9', '#1daabf')
      : grad(ctx, h, selected ? '#416083' : '#38456d', '#212e51', '#1c2444', '#111832'),
    selected ? accent : lit ? '#d1fff6' : '#61739e',
  )
  line(
    ctx,
    [
      [4, d],
      [d + 2, 2.5],
      [w * 0.48, 2.5],
    ],
    '#ffffff46',
    1.25,
  )
  ctx.save()
  path(ctx, 3, 2, w - 6, h - 10, d)
  ctx.clip()
  if (!lit) glow(ctx, 39, h * 0.37, h * 1.29, accent)
  const glare = ctx.createLinearGradient(0, 0, w, 0)
  glare.addColorStop(0, '#ffffff00')
  glare.addColorStop(0.39, '#ffffff0b')
  glare.addColorStop(0.65, '#ffffff00')
  ctx.fillStyle = glare
  ctx.fillRect(0, 0, w, h * 0.42)
  ctx.restore()
}
function chevron(ctx, cx, cy, d, dir, c) {
  const r = d / 2
  fill(ctx, cx - r, cy - r + 2, d, d, 7, '#090e26', '#516189')
  fill(
    ctx,
    cx - r + 1,
    cy - r,
    d - 2,
    d - 2,
    6,
    grad(ctx, cy + r, '#61719e', '#3b4a78', '#1f2a50'),
    '#7587b5',
  )
  line(
    ctx,
    [
      [cx - dir * r * 0.16, cy - r * 0.41],
      [cx + dir * r * 0.183, cy - 1],
      [cx - dir * r * 0.16, cy + r * 0.31],
    ],
    c,
    2.65,
  )
}
export function paintChoice(
  ctx,
  w,
  h,
  {
    kind,
    label,
    value,
    count = 1,
    index = 0,
    saved = false,
    option = false,
    selected = false,
    pose = 0,
  },
) {
  const c = colors[kind] || ice
  const cy = h * 0.5 - 4
  const small = w < 365
  const icon = Math.min(h * 0.95, w * 0.192),
    cx = icon * 0.65 + 4,
    left = Math.round(cx + icon * 0.62)
  const canCycle = count > 1 && !option
  const d = Math.min(h * 0.546, small ? 31 : 39)
  let right = canCycle ? 2 * d + (small ? 16 : 27) : option ? 38 : small ? 32 : 51
  const usable = w - left - right
  plate(ctx, w, h, c, false, selected)
  lamp(ctx, 4, cy - h * 0.204, 3, h * 0.4, c)
  ctx.save()
  ctx.translate(cx, cy + icon * 0.318)
  ctx.scale(1, 0.249)
  ctx.beginPath()
  ctx.arc(0, 0, 0.462 * icon, 0, Math.PI * 2)
  ctx.fillStyle = '#05091bdf'
  ctx.fill()
  ctx.strokeStyle = c + 'a3'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()
  ctx.save()
  ctx.shadowOffsetY = 4
  ctx.shadowBlur = 5
  ctx.shadowColor = '#03071bd9'
  ctx.drawImage(stamp(kind, pose), cx - icon * 0.5, cy - icon * 0.539, icon, icon)
  ctx.restore()
  const top = cy - Math.min(h * 0.147, 13)
  const f = small ? 10.7 : 12
  const counter =
    canCycle && (!saved || w > 365)
      ? '   ' + String(index + 1).padStart(2, '0') + ' / ' + String(count).padStart(2, '0')
      : ''
  text(ctx, label.toUpperCase() + counter, left, top, f, c, 700, usable - (saved ? 53 : 0), 'Menlo')
  if (saved) {
    const x = left + Math.min(usable - 50, 177)
    fill(ctx, x, top - 8, 48, 15.5, 4, '#0b3639', '#338e82')
    text(ctx, 'SAVED', x + 24, top + 0.4, 10, mint, 700, 47, 'Menlo', 'center')
  }
  text(
    ctx,
    value,
    left,
    cy + Math.min(h * 0.154, 13),
    Math.min(small ? 16.5 : 20.5, h * 0.275),
    '#f8fbff',
    700,
    usable,
    'Avenir Next',
  )
  if (canCycle) {
    chevron(ctx, w - right + d * 0.5 + 4, cy, d, -1, c)
    chevron(ctx, w - 12 - d * 0.5, cy, d, 1, c)
  } else if (option) {
    if (selected)
      line(
        ctx,
        [
          [w - 36, cy],
          [w - 31, cy + 5],
          [w - 20, cy - 7],
        ],
        mint,
        3,
      )
  } else {
    // One supplied value is fixed. Keep its padlock distinct from an arrow key.
    ctx.strokeStyle = '#a6b6d6'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.arc(w - 24, cy - 2, 4.5, Math.PI, 2 * Math.PI)
    ctx.stroke()
    fill(ctx, w - 31, cy - 1, 14, 10, 2, '#97a9cc')
    fill(ctx, w - 25, cy + 2, 2, 4, 0, ink)
  }
}

// Keep the four-module quiet zone around every matrix clear, including during the sweep.
export function paintTag(ctx, w, h, { code, scan = 0, drag = false }) {
  const matrix = qrMatrix(code)
  const small = w < 370
  const s = Math.min(h - 22, w * 0.273),
    x = Math.round((h - s) * 0.5 + 3),
    y = (h - s) * 0.5 - 3
  const mid = h / 2 - 3
  const lx = x + s + Math.min(w * 0.059, 28),
    usable = w - lx - 15
  plate(ctx, w, h, mint, false, drag)
  ctx.save()
  fill(ctx, x - 6, y - 4, s + 12, s + 12, 7, '#091b38', '#46afac')
  fill(ctx, x - 4, y - 4, s + 8, s + 10, 6, '#69bfbf', '#93fce9')
  fill(ctx, x - 2, y - 2, s + 4, s + 4, 4, '#f0fffe')
  const u = s / (matrix.length + 8)
  ctx.fillStyle = '#071028'
  matrix.forEach((row, j) =>
    row.forEach((dot, i) => {
      if (!dot) return
      const a = x + (i + 4) * u,
        b = y + (j + 4) * u
      ctx.fillRect(a, b, u + 0.25, u + 0.25)
    }),
  )
  ctx.shadowColor = mint
  ctx.shadowBlur = 7
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      const xx = x + s * 0.5 + i * (s * 0.5 + 7),
        yy = y + s * 0.5 + j * (s * 0.5 + 6)
      line(
        ctx,
        [
          [xx - i * 10, yy],
          [xx, yy],
          [xx, yy - j * 10],
        ],
        mint,
        2.3,
      )
    }
  ctx.restore()
  if (scan > 0) lamp(ctx, x - 9, y + s * scan, s + 18, 2, mint)
  text(ctx, 'SAMPLE QR CODE', lx, mid - h * 0.224, small ? 11 : 12.5, mint, 700, usable, 'Menlo')
  text(ctx, code, lx, mid, small ? 16 : 20, '#ffffff', 700, usable, 'Menlo')
  const y2 = mid + h * 0.231
  line(
    ctx,
    [
      [lx + 1, y2 - 2],
      [lx + 6, y2 + 3],
      [lx + 11, y2 - 2],
    ],
    mint,
    2,
  )
  line(
    ctx,
    [
      [lx + 1, y2 - 7],
      [lx + 6, y2 - 2],
      [lx + 11, y2 - 7],
    ],
    mint,
    2,
  )
  text(
    ctx,
    drag ? 'Release over the reader' : 'Tap to scan or drag to reader',
    lx + 19,
    y2,
    small ? 12.8 : 14,
    '#c1cfe9',
    500,
    usable - 19,
    'Arial',
  )
  if (w > 445) {
    for (let i = 0; i < 5; i++)
      line(
        ctx,
        [
          [w - 18 - i * 6, mid - 17],
          [w - 24 - i * 6, mid + 13],
        ],
        i === 0 ? mint : '#52688e',
        3,
      )
  }
}
export function paintReader(ctx, w, h, { active = false, error = false, ready = false, preview }) {
  const c = error ? '#ff839d' : ready ? mint : active ? ice : '#9cb3d7'
  fill(
    ctx,
    1,
    1,
    w - 2,
    h - 2,
    11,
    grad(ctx, h, '#0c112b', '#253153', '#4a5c87'),
    active || error ? c : '#485980',
  )
  fill(ctx, 4, 4, w - 8, h - 9, 9, grad(ctx, h, '#040924', '#09132b'), '#060d1e')
  const x = 16,
    y = h / 2 - 3
  const k = w < 320 ? 24 : 33,
    start = x + k + 13
  fill(ctx, x, y - 10, k, 22, 3, '#22375a', c)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 6; i++) fill(ctx, x + 4 + (i * (k - 9)) / 5, y - 6 + j * 5, 2, 2.6, 0, c)
  fill(ctx, x + 7, y + 5, k - 14, 2, 0, c)
  text(
    ctx,
    ready ? 'CODE MATCHED' : active ? 'READER ACTIVE' : 'SCAN OR ENTER THE CODE',
    start,
    y - 10,
    10.6,
    c,
    700,
    w - start - 22,
    'Menlo',
  )
  for (let i = 0; i < 3; i++)
    lamp(ctx, w - 18, y + i * 7 - 9, 4, 4, ready || active || error ? c : '#4f618a')
  if (preview !== undefined)
    text(
      ctx,
      preview || 'Enter sample code',
      start,
      y + 11,
      16,
      preview ? '#f2feff' : '#9caac8',
      500,
      w - start - 25,
      preview ? 'Menlo' : 'Arial',
    )
}
export function paintKey(ctx, w, h, { primary = false, label, pressed = false }) {
  const c = primary ? '#06263c' : '#eff4ff',
    y = h / 2 - 3
  const small = w < 179
  plate(ctx, w, h, primary ? mint : violet, primary, pressed)
  const f = small ? 14 : 16.8
  const icon = w > 135
  const width = Math.min(w - (icon ? 51 : 16), label.length * f * 0.527)
  const cx = (w - width - (icon ? 29 : 0)) / 2
  if (icon) {
    if (primary) {
      for (let i of [-1, 1])
        for (let j of [-1, 1]) {
          const xx = cx + 10 + i * 10,
            yy = y + j * 10
          line(
            ctx,
            [
              [xx - i * 6, yy],
              [xx, yy],
              [xx, yy - j * 6],
            ],
            c,
            2.1,
          )
        }
      line(
        ctx,
        [
          [cx - 2, y],
          [cx + 22, y],
        ],
        c,
        2,
      )
      fill(ctx, cx + 6, y - 5, 8, 10, 1, c + '66')
    } else {
      line(
        ctx,
        [
          [cx + 19, y - 7],
          [cx + 19, y + 2],
          [cx + 2, y + 2],
        ],
        c,
        2.35,
      )
      line(
        ctx,
        [
          [cx + 8, y - 4],
          [cx + 2, y + 2],
          [cx + 8, y + 8],
        ],
        c,
        2.35,
      )
    }
  }
  text(ctx, label, cx + (icon ? 29 : 0) + width / 2, y + 1, f, c, 700, width, 'Avenir Next', 'center')
}

export function paintStation(ctx, w, h, { mod, index, selected }) {
  const kind = instruments[mod][index],
    c = accents[index],
    size = Math.min(w - 3, h - 5)
  plate(ctx, w, h, c, false, selected)
  ctx.globalAlpha = selected ? 1 : 0.84
  ctx.drawImage(stamp(kind), w / 2 - size / 2, h / 2 - size / 2 - 4, size, size)
  if (selected) lamp(ctx, w * 0.29, h - 8, w * 0.42, 3, c)
}

// Menu and task icons are miniatures of the objects the operator will handle.
const symbols = {
  files: 'folder',
  film: 'reel',
  'clipboard-check': 'terminal',
  keyboard: 'keypad',
  video: 'camera',
  'file-text': 'cover',
  'folder-open': 'folder',
  'scan-line': 'scanner',
  'search-check': 'verify',
  'shield-check': 'shield',
  package: 'cargo',
  clapperboard: 'reel',
  upload: 'drive',
  'chart-column': 'bars',
  'user-round': 'pilot',
  'settings-2': 'gyro',
  'rotate-ccw': 'alarm',
  'gamepad-2': 'gamepad',
  'calendar-days': 'clock',
  layers: 'world',
  flag: 'alarm',
  trophy: 'reward',
  star: 'reward',
}
export function paintSymbol(ctx, w, h, { name, pose = 0 }) {
  const kind = symbols[name]
  if (!kind) return
  const size = Math.min(w, h)
  ctx.drawImage(stamp(kind, pose), (w - size) / 2, (h - size) / 2, size, size)
}
