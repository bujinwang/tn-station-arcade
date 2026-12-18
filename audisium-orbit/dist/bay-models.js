import * as T from './vendor/three.module.min.js'
import {
  mat,
  group,
  mesh,
  box,
  disk,
  ball,
  ring,
  rod,
  badge,
  tick,
  platform,
  paper,
  cover,
  folders,
  scanner,
  verify,
  shield,
  robot,
  white,
  ink,
  titanium,
  steel,
  accents,
} from './models.js'

const aqua = mat('#58f7f3', 0.87),
  lilac = mat('#976fff', 0.66),
  gold = mat('#ffb528', 0.26)
const violet = '#6244ce',
  deep = '#0b1334',
  silver = '#b8c4ee'
const tau = 2 * Math.PI
export const instruments = [
  ['cover', 'folders', 'scanner', 'verify', 'shield'],
  ['crate', 'reel', 'projector', 'film', 'seal'],
  ['terminal', 'diagnostics', 'bars'],
  ['drive', 'keypad'],
  ['camera', 'cases', 'telemetry'],
]
export const menuModels = {
  'Operator profile': 'pilot',
  Settings: 'gyro',
  'Reset simulation?': 'alarm',
  Controls: 'gamepad',
  'My schedule': 'clock',
  'My progress': 'bars',
  'Active folders': 'folders',
  'Receive a box': 'crate',
  'Choose workspace': 'world',
  'Report an issue': 'alarm',
  'Step complete': 'reward',
  'Level up!': 'reward',
  'Rework requested': 'alarm',
}
function lens(p, col, r, d, x, y, z) {
  const piece = disk(p, col, r, d, x, y, z)
  piece.rotation.x = Math.PI / 2
  return piece
}
function bezel(p, col, r, d, x, y, z) {
  const piece = ring(p, col, r, d, x, y, z)
  piece.rotation.x = 0
  return piece
}
function star(p, col, r, x, y, z) {
  const g = group(p, x, y, z)
  badge(
    g,
    col,
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5,
        k = i % 2 ? r * 0.54 : r
      return [k * Math.sin(a), k * Math.cos(a)]
    }),
    0,
    0.055,
    0.016,
  )
  return g
}
function crate(p, c, parts) {
  p.rotation.y = -0.43
  box(p, steel, 1.57, 1.13, 1.24, 0, 0.79, 0, 0.098)
  for (let j of [-1, 1]) {
    for (let side of [-1, 1]) box(p, silver, 0.16, 1.18, 0.17, j * 0.665, 0.77, 0.536 * side, 0.039)
    box(p, ink, 0.12, 0.69, 0.79, j * 0.76, 0.72, 0)
    for (let k = 0; k < 3; k++) box(p, titanium, 0.07, 0.087, 0.55, j * 0.804, 0.56 + k * 0.16, 0)
  }
  box(p, ink, 1.13, 0.75, 0.094, 0, 0.835, 0.596, 0.046)
  box(p, c, 1.17, 0.052, 0.045, 0, 0.443, 0.63)
  box(p, white, 0.81, 0.44, 0.04, 0, 0.845, 0.664)
  for (let i = 0; i < 12; i++)
    box(p, ink, i % 3 ? 0.019 : 0.041, 0.24, 0.023, (i - 5.5) * 0.052, 0.842, 0.691, 0.003)
  const lid = group(p, 0, 1.32, 0)
  box(lid, white, 1.68, 0.27, 1.34, 0, 0, 0, 0.062)
  box(lid, violet, 1.63, 0.07, 1.29, 0, -0.124, 0)
  for (let j of [-1, 1]) box(lid, c, 0.21, 0.09, 0.07, j * 0.55, 0.013, 0.659)
  parts.lid = lid
}
function reel(p, c, parts) {
  p.rotation.y = -0.34
  let r = group(p, 0, 1.019, 0)
  parts.spool = r
  lens(r, ink, 0.742, 0.392, 0, 0, 0)
  for (let s of [-1, 1]) {
    lens(r, titanium, 0.805, 0.074, 0, 0, s * 0.211)
    lens(r, white, 0.779, 0.04, 0, 0, s * 0.25)
    bezel(r, c, 0.757, 0.021, 0, 0, s * 0.278)
    for (let k = 0; k < 6; k++) {
      let a = (k * tau) / 6,
        x = 0.487 * Math.cos(a),
        y = 0.487 * Math.sin(a)
      lens(r, steel, 0.178, 0.022, x, y, s * 0.28)
      lens(r, ink, 0.141, 0.025, x, y, s * 0.29)
    }
  }
  lens(r, violet, 0.212, 0.152, 0, 0, 0.299)
  lens(r, c, 0.151, 0.049, 0, 0, 0.389)
  lens(r, deep, 0.074, 0.045, 0, 0, 0.417)
}
function projector(p, c, parts) {
  p.rotation.y = 0.34
  const q = group(p, 0, 0.15, 0)
  box(q, ink, 1.48, 0.3, 0.85, 0, 0.151, 0, 0.099)
  box(q, white, 1.53, 0.766, 0.81, 0, 0.557, 0, 0.11)
  box(q, steel, 1.29, 0.526, 0.146, 0, 0.531, 0.397, 0.07)
  for (let k of [-1, 1]) {
    let roll = group(q, k * 0.421, 1.275, 0)
    parts.rolls.push(roll)
    lens(roll, steel, 0.413, 0.291, 0, 0, 0)
    lens(roll, silver, 0.394, 0.076, 0, 0, 0.176)
    for (let j = 0; j < 5; j++)
      lens(
        roll,
        ink,
        0.081,
        0.021,
        0.243 * Math.sin((j * tau) / 5),
        0.243 * Math.cos((j * tau) / 5),
        0.221,
      )
    lens(roll, c, 0.091, 0.051, 0, 0, 0.232)
  }
  lens(q, ink, 0.299, 0.228, -0.24, 0.543, 0.515)
  lens(q, violet, 0.244, 0.124, -0.24, 0.543, 0.686)
  lens(q, deep, 0.203, 0.056, -0.24, 0.543, 0.774)
  bezel(q, aqua, 0.165, 0.018, -0.24, 0.543, 0.808)
  lens(q, c, 0.081, 0.01, -0.24, 0.543, 0.811)
  for (let i = 0; i < 3; i++)
    box(q, i === 1 ? c : titanium, 0.28, 0.042, 0.022, 0.33, 0.411 + i * 0.105, 0.476)
}
function film(p, c, parts) {
  p.rotation.y = -0.24
  const strip = group(p, 0, 1.01, 0)
  strip.rotation.z = -0.09
  parts.strip = strip
  box(strip, deep, 1.53, 1.525, 0.132, 0, 0, 0, 0.044)
  for (let i = 0; i < 2; i++) {
    let y = i * 0.704 - 0.352
    box(strip, i === 1 ? c : violet, 1.097, 0.626, 0.04, 0, y, 0.083)
    box(strip, steel, 1.023, 0.545, 0.022, 0, y, 0.112)
    const g = group(strip, 0, y, 0.132)
    badge(
      g,
      '#9dc7ff',
      [
        [-0.47, -0.24],
        [-0.155, 0.115],
        [0.043, -0.1],
        [0.207, 0.062],
        [0.47, -0.24],
      ],
      0,
      0.011,
      0.008,
    )
    lens(g, i ? gold : aqua, 0.074, 0.019, 0.31, 0.124, 0.017)
  }
  for (let side of [-1, 1])
    for (let j = 0; j < 9; j++)
      box(strip, white, 0.095, 0.091, 0.024, 0.652 * side, -0.639 + j * 0.16, 0.066, 0.01)
}
function terminal(p, c, parts) {
  p.rotation.y = -0.32
  box(p, steel, 1.124, 0.136, 0.736, 0, 0.237, 0, 0.064)
  box(p, titanium, 0.395, 0.504, 0.211, 0, 0.513, 0)
  const scr = group(p, 0, 1.18, 0)
  box(scr, white, 1.75, 1.199, 0.252, 0, 0, 0, 0.12)
  box(scr, ink, 1.63, 1.098, 0.111, 0, 0.011, 0.099, 0.051)
  box(scr, deep, 1.466, 0.916, 0.074, 0, 0.028, 0.145)
  for (let j = 0; j < 3; j++)
    lens(scr, [c, lilac, aqua][j], 0.032, 0.018, -0.594 + j * 0.102, 0.361, 0.189)
  if (parts.kind === 'diagnostics') {
    lens(scr, violet, 0.336, 0.065, 0, -0.027, 0.192)
    bezel(scr, aqua, 0.346, 0.022, 0, -0.027, 0.251)
    tick(scr, aqua, 0, -0.039, 0.245, 0.656)
  } else {
    for (let i = 0; i < 5; i++) {
      const px = box(
        scr,
        i % 2 ? c : aqua,
        [0.84, 0.49, 0.681, 0.899, 0.557][i],
        0.058,
        0.021,
        0,
        0.182 - 0.129 * i,
        0.197,
      )
      px.position.x = -0.55 + px.geometry.parameters.width * 0.5
      parts.lines.push(px)
    }
  }
}
function bars(p, c, parts) {
  p.rotation.y = 0.36
  box(p, steel, 1.69, 0.17, 0.734, 0, 0.27, 0, 0.056)
  box(p, c, 1.47, 0.037, 0.04, 0, 0.278, 0.358)
  for (let j = 0; j < 4; j++) {
    let g = group(p, (j - 1.5) * 0.397, 0.346, 0)
    let h = [0.568, 0.948, 0.749, 1.365][j]
    box(g, [violet, '#7179ea', '#528fe3', '#209fbe'][j], 0.306, h, 0.437, 0, h / 2, 0, 0.046)
    box(g, j === 3 ? aqua : c, 0.31, 0.067, 0.44, 0, h, 0)
    for (let k = 0.127; k < h - 0.08; k += 0.157) box(g, deep, 0.29, 0.017, 0.015, 0, k, 0.217, 0.003)
    parts.bars.push(g)
  }
}
function drive(p, c, parts) {
  p.rotation.y = 0.34
  for (let k = 0; k < 3; k++) {
    let d = group(p, 0, 0.38 + 0.3 * k, 0)
    box(d, k % 2 ? steel : silver, 1.42, 0.293, 0.955, 0, 0, 0, 0.087)
    box(d, deep, 1.224, 0.157, 0.048, 0, 0, 0.469)
    for (let j = 0; j < 3; j++)
      lens(d, j === k ? aqua : violet, 0.038, 0.029, 0.304 + 0.101 * j, 0, 0.494)
    box(d, c, 0.409, 0.035, 0.05, -0.25, 0, 0.489)
    parts.bars.push(d)
  }
  parts.file = paper(p, 0.94, 0.904, 0, 1.424, -0.046)
  parts.file.rotation.x = -0.263
}
function keypad(p, c, parts) {
  p.rotation.y = -0.32
  const q = group(p, 0, 0.958, 0)
  q.rotation.x = -0.296
  box(q, silver, 1.238, 1.655, 0.278, 0, 0, 0, 0.11)
  box(q, ink, 1.156, 1.559, 0.121, 0, 0, 0.115, 0.059)
  box(q, deep, 1, 0.31, 0.052, 0, 0.517, 0.179)
  for (let j = 0; j < 4; j++)
    parts.lamps.push(box(q, steel, 0.147, 0.073, 0.042, (j - 1.5) * 0.215, 0.52, 0.199))
  for (let i = 0; i < 12; i++) {
    const cap = box(
      q,
      i === 11 ? c : i % 3 === 2 ? violet : white,
      0.244,
      0.176,
      0.151,
      (i % 3) * 0.328 - 0.328,
      0.189 - Math.floor(i / 3) * 0.245,
      0.234,
      0.047,
    )
    parts.keys.push(cap)
  }
}
function camera(p, c, parts) {
  p.rotation.y = -0.361
  box(p, ink, 1.25, 1.524, 0.616, 0, 1.012, 0, 0.133)
  box(p, titanium, 1.132, 1.425, 0.17, 0, 1.043, 0.277, 0.084)
  box(p, steel, 1.044, 1.339, 0.177, 0, 1.043, 0.305, 0.086)
  lens(p, deep, 0.421, 0.215, 0, 1.225, 0.448)
  bezel(p, c, 0.373, 0.025, 0, 1.225, 0.55)
  lens(p, '#6a6ee2', 0.3, 0.09, 0, 1.225, 0.556)
  lens(p, deep, 0.245, 0.051, 0, 1.225, 0.598)
  lens(p, '#4075ba', 0.135, 0.022, 0, 1.225, 0.633)
  lens(p, aqua, 0.065, 0.013, -0.054, 1.285, 0.652)
  box(p, ink, 0.691, 0.26, 0.111, 0, 0.573, 0.407)
  parts.lamps.push(lens(p, aqua, 0.064, 0.041, -0.205, 0.58, 0.481))
  for (let i = 0; i < 3; i++) box(p, titanium, 0.043, 0.117, 0.024, 0.043 + i * 0.076, 0.578, 0.466)
}
function clock(p, c, parts) {
  p.rotation.y = -0.295
  const b = group(p, 0, 1.033, 0)
  lens(b, violet, 0.82, 0.311, 0, 0, 0)
  bezel(b, white, 0.76, 0.085, 0, 0, 0.144)
  lens(b, ink, 0.715, 0.043, 0, 0, 0.151)
  bezel(b, c, 0.681, 0.018, 0, 0, 0.185)
  for (let k = 0; k < 12; k++) {
    const wedge = group(b)
    wedge.rotation.z = (k * tau) / 12
    box(wedge, k % 3 === 0 ? c : titanium, 0.042, 0.091, 0.038, 0, 0.574, 0.197)
  }
  rod(b, white, [0, 0, 0.244], [-0.284, 0.147, 0.244], 0.046)
  rod(b, white, [0, 0, 0.238], [0.256, 0.385, 0.238], 0.041)
  parts.hand = group(b)
  rod(parts.hand, c, [0, -0.112, 0.273], [0, 0.543, 0.273], 0.016)
  lens(b, c, 0.076, 0.056, 0, 0, 0.298)
}
function gyro(p, c, parts) {
  const g = group(p, 0, 1.052, 0)
  for (let j = 0; j < 3; j++) {
    let hoop = group(g)
    bezel(hoop, [c, silver, violet][j], 0.789 - 0.135 * j, 0.045, 0, 0, 0)
    ball(hoop, white, 0.085, 0.085, 0.085, 0, 0.789 - 0.135 * j, 0)
    parts.rolls.push(hoop)
  }
  mesh(g, new T.IcosahedronGeometry(0.368, 0), mat('#50dffc', 0.42), 0, 0, 0)
}
function gamepad(p, c, parts) {
  p.rotation.y = 0.31
  const pad = group(p, 0, 1, 0)
  pad.rotation.x = -0.15
  box(pad, white, 1.74, 0.916, 0.526, 0, 0, 0, 0.223)
  for (let side of [-1, 1]) {
    const h = group(pad, 0.657 * side, -0.224, 0)
    h.rotation.z = 0.333 * side
    box(h, white, 0.504, 1.063, 0.523, 0, 0, 0, 0.232)
    lens(pad, ink, 0.156, 0.141, 0.251 * side, -0.178, 0.263)
    lens(pad, violet, 0.119, 0.053, 0.251 * side, -0.178, 0.353)
    box(pad, violet, 0.395, 0.158, 0.244, 0.51 * side, 0.439, 0, 0.047)
  }
  for (let j = 0; j < 4; j++)
    lens(
      pad,
      [aqua, c, lilac, gold][j],
      0.081,
      0.095,
      0.497 + 0.174 * Math.cos((j * tau) / 4),
      0.125 + 0.174 * Math.sin((j * tau) / 4),
      0.274,
    )
  for (let j = 0; j < 2; j++)
    box(pad, ink, 0.427, 0.149, 0.081, -0.495, 0.102, 0.279).rotation.z = (j * Math.PI) / 2
  box(pad, c, 0.174, 0.057, 0.058, 0, 0.158, 0.262)
}
function alarm(p, c, parts) {
  p.rotation.y = -0.284
  const g = group(p, 0, 0.942, 0)
  for (let i = 0; i < 3; i++) {
    const plate = group(g, 0, 0, i * 0.09)
    plate.scale.setScalar([1, 0.941, 0.818][i])
    badge(
      plate,
      [ink, c, '#652339'][i],
      [
        [0, 0.86],
        [0.815, -0.61],
        [-0.815, -0.61],
      ],
      -0.124,
      0.086,
      0.065,
    )
  }
  box(g, white, 0.144, 0.551, 0.101, 0, 0.104, 0.184, 0.045)
  lens(g, white, 0.084, 0.102, 0, -0.329, 0.192)
}
function reward(p, c, parts) {
  const coin = group(p, 0, 1.066, 0)
  parts.coin = coin
  lens(coin, '#b56c1c', 0.742, 0.252, 0, 0, 0)
  for (let j = 0; j < 24; j++) {
    let k = group(coin)
    k.rotation.z = (j * tau) / 24
    box(k, gold, 0.095, 0.044, 0.197, 0, 0.721, 0)
  }
  for (let side of [-1, 1]) {
    let face = group(coin)
    if (side < 0) face.rotation.y = Math.PI
    lens(face, gold, 0.755, 0.087, 0, 0, 0.126)
    bezel(face, mat('#ffda68', 0.377), 0.693, 0.039, 0, 0, 0.17)
    lens(face, ink, 0.629, 0.044, 0, 0, 0.173)
    bezel(face, c, 0.555, 0.017, 0, 0, 0.213)
    star(face, gold, 0.468, 0, 0, 0.202)
    star(face, mat('#ffe576', 0.28), 0.34, 0, 0, 0.266)
  }
}
function world(p, c, parts) {
  const globe = group(p, 0, 1.035, 0)
  ball(globe, '#253894', 0.659, 0.659, 0.659, 0, 0, 0)
  for (let j = 0; j < 7; j++) {
    const k = group(globe)
    k.rotation.y = (j * Math.PI) / 7
    bezel(k, lilac, 0.664, 0.009, 0, 0, 0)
    if (j > 0)
      ring(
        globe,
        c,
        0.669 * Math.sin((j * Math.PI) / 7),
        0.009,
        0,
        0.669 * Math.cos((j * Math.PI) / 7),
        0,
      )
  }
  const orbit = ring(globe, aqua, 0.974, 0.026, 0, 0, 0)
  orbit.rotation.set(1.06, 0.2, 0.186)
  parts.orb = group(globe)
  ball(parts.orb, white, 0.103, 0.103, 0.103, 0.882, 0, 0)
}
const builders = {
  cover,
  folders,
  scanner: (p) => scanner(p, false),
  verify,
  shield,
  crate,
  reel,
  projector,
  film,
  seal: shield,
  terminal,
  diagnostics: terminal,
  bars,
  drive,
  keypad,
  camera,
  cases: folders,
  telemetry: bars,
  clock,
  gyro,
  gamepad,
  alarm,
  reward,
  world,
  pilot: (p) => {
    const b = robot()
    b.scale.setScalar(1.27)
    b.position.y = 0.252
    p.add(b)
  },
}

export function buildBay(kind, index) {
  const root = new T.Group(),
    base = platform(root, index),
    prop = group(root)
  const c = mat(accents[index], 0.87)
  const parts = { kind, rolls: [], lines: [], bars: [], keys: [], lamps: [] }
  builders[kind](prop, c, parts)
  Object.assign(parts, prop.userData)
  const pivot = group(root)
  pivot.add(prop)
  if (['cover', 'folders', 'scanner', 'verify', 'shield', 'seal', 'cases'].includes(kind))
    pivot.scale.setScalar(1.042)
  const meter = []
  for (let i = 0; i < 10; i++) {
    const s = group(base)
    s.rotation.y = (i - 4.5) * 0.121
    meter.push(box(s, steel, 0.103, 0.029, 0.064, 0, 0.108, 1.057, 0.009))
  }
  return { root, prop, pivot, base, parts, meter, c, index, kind }
}

export function animateBay(
  model,
  {
    t = 0,
    spin = 0,
    pulse = 0,
    turn = 0,
    scan = 0,
    progress = 0,
    orientation = 0,
    reduced = false,
    control = 0,
  } = {},
) {
  const { parts: h, pivot, base, c, meter } = model
  if (reduced) {
    t = 0
    pulse = 0
    turn = 0
    scan = 0
  }
  const q = Math.sin(t * 1.81)
  base.rotation.y = spin
  pivot.rotation.y = spin + (reduced ? 0 : 0.17 * Math.sin(t * 0.82)) + 0.115 * pulse
  pivot.position.y = 0.048 + q * 0.043 + pulse * 0.076
  meter.forEach((part, i) => (part.material = i < Math.round(progress * 10) ? c : mat(steel)))
  if (h.clip) h.clip.position.y = 0.987 + 0.093 * progress
  if (h.folders)
    h.folders.forEach((part, i) => {
      part.position.y = 0.083 + (i < progress * 3 ? 0.25 : 0.036 * q) + 0.109 * pulse
    })
  if (h.sheet) {
    h.sheet.scale.y = scan ? 1 - 0.9 * scan : 1
    h.sheet.position.y = 0.415 * h.sheet.scale.y - 0.006 - 0.012 * q
    h.scan.position.z = 0.085 + 0.196 * Math.sin(t * (scan ? 13 : 2))
    h.scan.scale.x = scan ? 1.125 : 1
  }
  if (h.glass) {
    h.glass.position.x = 0.21 + 0.14 * Math.sin(t * 1.44) + turn * 0.135
    h.glass.position.y = 1.019 + Math.sin(t) * 0.114
    h.doc.rotation.y = turn * Math.PI
    h.doc.rotation.z = (orientation * Math.PI) / 180
  }
  if (h.crest) {
    h.crest.rotation.y = -0.061 * q + turn * 1.28
    h.crest.position.y = 1.035 + pulse * 0.09
  }
  if (h.lid) h.lid.position.y = 1.32 + progress * 0.163 + pulse * 0.22
  if (h.spool) h.spool.rotation.z = t * 0.52 + pulse * 0.31
  h.rolls.forEach((k, j) => {
    if (h.kind === 'gyro') {
      k.rotation.y = t * 0.69 + j * 1.024
      k.rotation.x = 0.71 + j * 0.541 + t * 0.48
    } else k.rotation.z = -t * (scan ? 3 : 0.68)
  })
  if (h.strip) h.strip.rotation.z = -0.09 + turn + 0.07 * q + (orientation * Math.PI) / 180
  h.lines.forEach((v, i) => (v.scale.x = 0.755 + 0.218 * Math.cos(i + t * 2)))
  h.bars.forEach((v, i) => {
    if (h.kind === 'drive') v.position.y = 0.38 + i * 0.3 + i * pulse * 0.082
    else v.scale.y = 0.884 + 0.103 * Math.sin(t * 2 + i) + progress * 0.104
  })
  if (h.file) h.file.position.y = 1.424 - 0.324 * progress + 0.075 * q
  if (h.keys.length) {
    h.keys.forEach((k, i) => (k.position.z = 0.234 - (i === control % 12 ? 0.063 * pulse : 0)))
  }
  h.lamps.forEach(
    (k, i) => (k.material = i < progress * h.lamps.length || h.kind === 'camera' ? aqua : mat(steel)),
  )
  if (h.hand) h.hand.rotation.z = -t * 0.68
  if (h.coin) h.coin.rotation.y = -0.33 + Math.sin(t * 1.21) * 0.42 + turn * tau
  if (h.orb) h.orb.rotation.y = t * 0.91
}
