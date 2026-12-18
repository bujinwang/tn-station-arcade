import * as T from './vendor/three.module.min.js'
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js'

export const accents = ['#46f8d2', '#ffb94f', '#ae86ff', '#56ccff', '#ff829c']
const plates = ['#1e857f', '#ae5d1d', '#7441d8', '#256ad0', '#bd385c']
const tones = ['#2ddbb7', '#ffa326', '#9055fa', '#388eff', '#fa557b']
const white = '#e6ecff',
  ink = '#191f40',
  titanium = '#657391',
  steel = '#343f66'
const vector = new T.Vector3(),
  Y = new T.Vector3(0, 1, 0)
const cache = new Map()
function mat(color, lum = 0, metal = 0.16, r = 0.38) {
  const k = [color, lum, metal, r].join()
  if (!cache.has(k))
    cache.set(
      k,
      new T.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: lum,
        roughness: r,
        metalness: metal,
      }),
    )
  return cache.get(k)
}
function group(parent, x = 0, y = 0, z = 0) {
  const o = new T.Group()
  parent.add(o)
  o.position.set(x, y, z)
  return o
}
function mesh(o, g, c, x, y, z) {
  let m = new T.Mesh(g, c.isMaterial ? c : mat(c))
  o.add(m)
  m.position.set(x, y, z)
  return m
}
function box(o, c, w, h, d, x, y, z, b = 0.025) {
  return mesh(o, b ? new RoundedBoxGeometry(w, h, d, 2, b) : new T.BoxGeometry(w, h, d), c, x, y, z)
}
function disk(o, c, w, h, x, y, z, r = w, n = 64) {
  return mesh(o, new T.CylinderGeometry(w, r, h, n), c, x, y, z)
}
function ball(o, c, w, h, d, x, y, z) {
  let m = mesh(o, new T.SphereGeometry(1, 28, 20), c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
function ring(o, c, r, d, x, y, z) {
  let m = mesh(o, new T.TorusGeometry(r, d, 8, 80), c, x, y, z)
  m.rotation.x = Math.PI / 2
  return m
}
function rod(o, c, a, b, r) {
  const v = vector.fromArray(b).sub(new T.Vector3(...a))
  const m = disk(o, c, r, v.length(), ...a.map((n, i) => (n + b[i]) / 2), r, 12)
  m.quaternion.setFromUnitVectors(Y, v.normalize())
  return m
}
function badge(o, c, verts, z, th = 0.055, b = 0.025) {
  const s = new T.Shape(verts.map((p) => new T.Vector2(...p)))
  s.closePath()
  const g = new T.ExtrudeGeometry(s, { depth: th, bevelSize: b, bevelThickness: b, bevelSegments: 3 })
  return mesh(o, g, c, 0, 0, z)
}
function tick(o, c, x, y, z, size) {
  let s = group(o, x, y, z)
  s.scale.setScalar(size)
  badge(
    s,
    c,
    [
      [-0.36, 0.02],
      [-0.25, 0.13],
      [-0.096, -0.02],
      [0.25, 0.32],
      [0.36, 0.21],
      [-0.096, -0.25],
    ],
    0,
    0.03,
    0.014,
  )
}
// The same geometry is used in all five workspaces.
function platform(root, i) {
  const base = group(root),
    a = accents[i],
    hue = plates[i],
    lamp = mat(a, 1.35),
    lit = mat(tones[i], 0.78)
  disk(base, ink, 0.82, 0.18, 0, -0.45, 0, 0.6, 12)
  disk(base, lit, 0.89, 0.055, 0, -0.385, 0, 0.86, 12)
  disk(base, steel, 1.12, 0.11, 0, -0.313, 0, 0.94, 12)
  disk(base, ink, 1.24, 0.23, 0, -0.228, 0, 1.13, 12)
  disk(base, lit, 1.29, 0.07, 0, -0.122, 0, 1.255)
  disk(base, lamp, 1.296, 0.029, 0, -0.085, 0)
  disk(base, mat('#5a658d', 0.04), 1.32, 0.085, 0, -0.036, 0, 1.305)
  disk(base, steel, 1.287, 0.056, 0, 0.02, 0, 1.328)
  disk(base, ink, 1.22, 0.025, 0, 0.055, 0)
  disk(base, mat(hue, 0.27), 1.15, 0.026, 0, 0.072, 0)
  disk(base, mat(steel, 0.12), 1.025, 0.03, 0, 0.082, 0)
  disk(base, mat(ink, 0.1), 0.898, 0.02, 0, 0.098, 0)
  ring(base, lamp, 1.154, 0.017, 0, 0.089, 0)
  ring(base, lit, 0.917, 0.013, 0, 0.102, 0)
  for (let j = 0; j < 12; j++) {
    let slice = group(base)
    slice.rotation.y = ((j + 0.5) * Math.PI) / 6
    box(slice, '#394464', 0.48, 0.152, 0.08, 0, -0.243, 1.154)
    box(slice, '#131837', 0.397, 0.091, 0.075, 0, -0.233, 1.188)
    if (j % 3 === 0) box(slice, lamp, 0.285, 0.035, 0.018, 0, -0.233, 1.23, 0.008)
    else
      for (let k = 0; k < 3; k++)
        box(slice, k === 0 ? lit : titanium, 0.055, 0.042, 0.018, 0.085 * (k - 1), -0.227, 1.23, 0.007)
    for (let k of [-1, 1])
      box(slice, j % 2 ? lamp : titanium, 0.072, 0.015, 0.028, k * 0.064, 0.059, 1.244, 0.003)
    if (j % 3 === 0) box(slice, lit, 0.16, 0.01, 0.019, 0, 0.102, 0.976, 0.004)
  }
  return base
}
function paper(g, w, h, x, y, z, col = '#ffffff', lines = true) {
  let p = group(g, x, y, z)
  box(p, col, w, h, 0.036, 0, 0, 0, 0.017)
  if (lines) {
    box(p, '#7e8bc8', w * 0.36, h * 0.075, 0.02, -w * 0.19, h * 0.31, 0.02, 0.008)
    for (let j = 0; j < 4; j++)
      box(
        p,
        '#a5b5df',
        w * (j === 3 ? 0.49 : 0.73),
        h * 0.038,
        0.014,
        j === 3 ? -w * 0.118 : 0,
        h * (0.12 - j * 0.126),
        0.023,
        0.004,
      )
  }
  return p
}
function cover(p) {
  p.rotation.y = 0.37
  const card = group(p, 0, 0.987, 0)
  p.userData.clip = card
  card.rotation.x = -0.23
  box(card, '#118f88', 1.2, 1.53, 0.215, 0, 0, 0, 0.11)
  box(card, '#50e2c4', 1.17, 1.5, 0.108, 0, 0.018, 0.091, 0.052)
  box(card, white, 1.017, 1.291, 0.069, 0, -0.016, 0.15, 0.035)
  box(card, '#bacde8', 0.48, 0.187, 0.1, 0, 0.637, 0.224, 0.048)
  box(card, steel, 0.53, 0.177, 0.11, 0, 0.678, 0.192, 0.047)
  box(card, titanium, 0.237, 0.163, 0.077, 0, 0.789, 0.196, 0.036)
  box(card, ink, 0.088, 0.065, 0.025, 0, 0.802, 0.236, 0.02)
  for (let k = 0; k < 3; k++) {
    const y = 0.288 - 0.286 * k
    box(card, '#12b896', 0.167, 0.17, 0.031, -0.311, y, 0.202, 0.012)
    tick(card, '#ffffff', -0.31, y, 0.224, 0.175)
    box(
      card,
      k === 2 ? '#aab4dc' : '#6273a0',
      k === 1 ? 0.45 : 0.51,
      0.067,
      0.023,
      0.123,
      y,
      0.201,
      0.011,
    )
  }
  const pile = group(p, 0.53, 0.203, 0.41)
  pile.rotation.y = 0.12
  for (let k = 0; k < 4; k++)
    box(
      pile,
      k === 0 ? ink : k % 2 ? white : '#acbed8',
      0.47,
      0.055,
      0.52,
      0,
      k * 0.052,
      0,
      0.017,
    ).rotation.y = k * 0.06
  for (let k = 0; k < 6; k++)
    box(pile, ink, 0.012 + (k % 3) * 0.011, 0.01, 0.117, (k - 2.5) * 0.044, 0.185, 0.04, 0.002)
}
function folders(p) {
  p.rotation.y = 0.32
  const f = group(p, 0, 0.27, 0)
  p.userData.folders = []
  box(f, '#dc7621', 1.52, 0.158, 0.73, 0, 0, 0, 0.078)
  for (let j = 0; j < 3; j++) {
    const sub = group(f, 0, 0.568 - j * 0.093, -0.33 + 0.255 * j)
    sub.rotation.x = -0.152 + j * 0.15
    const c = ['#ffa632', '#f78424', '#fb9a24'][j]
    box(sub, c, 1.54, 1.096 - j * 0.056, 0.114, 0, 0, 0, 0.052)
    box(sub, c, 0.63, 0.211, 0.114, j === 1 ? 0.35 : -0.414, 0.562 - j * 0.025, 0, 0.053)
    const sheet = paper(sub, 1.28, 1.05, 0, 0.083, 0.095, '#fff5dc', false)
    sheet.rotation.z = j % 2 ? 0.098 : -0.074
    p.userData.folders.push(sheet)
    box(sheet, '#b9acc0', 0.52, 0.047, 0.021, -0.259, 0.422, 0.024)
  }
  let flap = group(f, 0, 0.427, 0.39)
  flap.rotation.x = 0.267
  box(flap, '#ffae19', 1.59, 0.94, 0.145, 0, 0, 0, 0.071)
  box(flap, '#ffc644', 1.56, 0.902, 0.075, 0, 0.011, 0.055, 0.036)
  box(flap, '#fff6d9', 0.522, 0.195, 0.02, -0.365, 0.19, 0.102, 0.012)
  for (let j = 0; j < 2; j++)
    box(
      flap,
      '#e5902d',
      j ? 0.24 : 0.37,
      0.029,
      0.02,
      j ? -0.432 : -0.368,
      0.225 - j * 0.065,
      0.114,
      0.009,
    )
}
function scanner(p, film) {
  p.rotation.y = -0.3
  const body = group(p, -0.056, 0.12, -0.035)
  box(body, ink, 1.54, 0.258, 1.065, 0, 0.15, 0, 0.115)
  box(body, '#909aca', 1.56, 0.184, 1.084, 0, 0.229, 0, 0.088)
  box(body, '#53438f', 1.51, 0.375, 0.913, 0, 0.44, -0.11, 0.089)
  box(body, white, 1.65, 0.473, 1.073, 0, 0.684, -0.024, 0.116)
  box(body, '#b9bfea', 1.57, 0.194, 0.857, 0, 0.91, -0.036, 0.094)
  box(body, steel, 1.212, 0.096, 0.49, 0, 1, -0.124, 0.042)
  box(body, ink, 1.085, 0.103, 0.188, 0, 1.021, -0.14, 0.044)
  box(body, ink, 1.314, 0.28, 0.095, 0, 0.578, 0.51, 0.042)
  box(body, mat('#8765fa', 1), 1.125, 0.038, 0.024, 0, 0.667, 0.566, 0.011)
  for (let i = 0; i < 2; i++)
    box(body, '#6655bd', 0.135, 0.057, 0.103, 0.52 - 0.187 * i, 0.802, 0.462, 0.027)
  box(body, mat('#1efcdf', 1.16), 0.105, 0.042, 0.035, 0.516, 0.804, 0.509, 0.017)
  box(body, steel, 0.47, 0.113, 0.102, -0.41, 0.802, 0.455, 0.046)
  box(body, mat('#3eedfc', 0.66), 0.294, 0.047, 0.032, -0.45, 0.806, 0.505, 0.015)
  for (let j = 0; j < 5; j++)
    box(body, titanium, 0.046, 0.12, 0.04, 0.819, 0.58, -0.273 + j * 0.096, 0.015)
  const feed = group(body, 0, 1.024, -0.144)
  feed.rotation.x = -0.326
  let page = paper(feed, 0.865, 0.845, 0, 0.353, 0, '#f5f4ff', !film)
  if (film) for (let j = 0; j < 3; j++) box(page, steel, 0.59, 0.139, 0.017, 0, 0.23 - j * 0.23, 0.026)
  p.userData.sheet = page
  let tray = group(body, 0, 0.26, 0.568)
  tray.rotation.x = 0.09
  box(tray, ink, 1.25, 0.143, 0.752, 0, 0, 0, 0.065)
  box(tray, '#9986f2', 1.128, 0.087, 0.662, 0, 0.057, 0.023, 0.036)
  for (let j = 0; j < 3; j++)
    box(tray, j === 1 ? '#b8b8e8' : '#fbfaff', 0.87, 0.037, 0.619, 0, 0.104 + j * 0.037, 0.023, 0.017)
  for (let j = 0; j < 4; j++)
    box(tray, '#8c85cc', 0.61, 0.007, 0.023, 0, 0.198, 0.002 + j * 0.062, 0.003)
  let scan = box(tray, mat('#53ffef', 1.3), 1.05, 0.022, 0.023, 0, 0.202, 0.182, 0.01)
  p.userData.scan = scan
}
function verify(p) {
  p.rotation.y = -0.31
  const doc = group(p, -0.144, 0.945, -0.123)
  p.userData.doc = doc
  doc.rotation.x = -0.163
  box(doc, '#3079ec', 1.05, 1.388, 0.166, 0, 0, 0, 0.077)
  box(doc, white, 0.994, 1.348, 0.081, 0, 0.021, 0.08, 0.04)
  for (let i = 0; i < 4; i++)
    box(
      doc,
      i === 0 ? '#4e86ef' : '#8aa2d9',
      i === 0 ? 0.41 : 0.695,
      0.065,
      0.023,
      i === 0 ? -0.137 : 0,
      0.451 - i * 0.177,
      0.13,
      0.01,
    )
  const glass = group(p, 0.21, 1.019, 0.34)
  p.userData.glass = glass
  rod(glass, ink, [0.279, -0.278, 0], [0.788, -0.846, 0], 0.101)
  rod(glass, '#55bcff', [0.34, -0.346, 0], [0.441, -0.463, 0], 0.12)
  rod(glass, '#3586ee', [0.422, -0.45, 0], [0.767, -0.835, 0], 0.134)
  ball(glass, '#2777d4', 0.129, 0.127, 0.124, 0.765, -0.834, 0)
  ring(glass, '#164eaf', 0.441, 0.106, 0, 0, -0.05).rotation.x = 0
  ring(glass, mat('#53bcff', 0.25), 0.429, 0.071, 0, 0, 0.045).rotation.x = 0
  disk(glass, mat('#244fa6', 0.18), 0.394, 0.038, 0, 0, 0).rotation.x = Math.PI / 2
  tick(glass, mat('#9afff2', 0.44), 0, 0, 0.055, 0.756)
}
function shield(p) {
  p.rotation.y = -0.417
  const crest = group(p, 0, 1.035, 0)
  p.userData.crest = crest
  crest.rotation.x = -0.151
  for (let j = 0; j < 4; j++) {
    let s = group(crest, 0, 0, 0.124 * j)
    s.scale.setScalar([1, 0.966, 0.83, 0.755][j])
    badge(
      s,
      ['#a22c57', '#ff98ac', '#ed395f', '#fe5478'][j],
      [
        [0, 0.815],
        [0.698, 0.52],
        [0.68, -0.021],
        [0.585, -0.348],
        [0.397, -0.593],
        [0, -0.845],
        [-0.397, -0.593],
        [-0.585, -0.348],
        [-0.68, -0.021],
        [-0.698, 0.52],
      ],
      -0.246,
      0.098,
      0.049,
    )
  }
  tick(crest, mat('#ffffff', 0.3), 0, 0.015, 0.256, 1.084)
}
export function robot() {
  const r = new T.Group()
  const face = group(r, 0, 0.818, 0)
  face.rotation.x = -0.237
  box(face, white, 0.856, 0.671, 0.66, 0, 0, 0, 0.267)
  box(face, '#6051ad', 0.778, 0.511, 0.267, 0, 0, 0.211, 0.133)
  box(face, mat('#131634', 0, 0.45, 0.19), 0.708, 0.442, 0.238, 0, 0.007, 0.249, 0.119)
  for (let s of [-1, 1]) {
    box(face, mat('#4fffe8', 1.22), 0.077, 0.151, 0.036, 0.137 * s, 0.024, 0.373, 0.018)
    disk(face, '#7d5ae3', 0.154, 0.116, s * 0.417, 0.003, 0).rotation.z = Math.PI / 2
    disk(face, mat('#a998ff', 0.47), 0.094, 0.03, s * 0.48, 0.003, 0).rotation.z = Math.PI / 2
    ball(r, white, 0.106, 0.19, 0.119, 0.304 * s, 0.334, 0).rotation.z = s * 0.33
  }
  rod(face, '#8279dc', [0, 0.263, 0], [0, 0.471, 0], 0.027)
  ball(face, mat('#60f3ff', 0.79), 0.072, 0.072, 0.072, 0, 0.489, 0)
  ball(r, white, 0.259, 0.285, 0.218, 0, 0.352, 0)
  disk(r, '#7451c4', 0.199, 0.117, 0, 0.148, 0, 0.143)
  disk(r, mat('#73efff', 1.3), 0.122, 0.044, 0, 0.072, 0)
  box(r, '#7154cc', 0.197, 0.127, 0.051, 0, 0.369, 0.19)
  box(r, mat('#69faff', 0.87), 0.093, 0.044, 0.028, 0, 0.378, 0.216)
  return r
}
export function buildStation(i, model = i, film = false, custom = null) {
  const root = custom?.root ?? new T.Group()
  const base = custom?.base ?? platform(root, i)
  const prop = custom?.prop ?? group(root)
  if (!custom) [cover, folders, scanner, verify, shield][model](prop, film)
  const marker = group(root)
  ring(marker, mat(accents[i], 1.6), 1.399, 0.014, 0, 0.012, 0)
  for (let j = 0; j < 4; j++) {
    const s = group(marker)
    s.rotation.y = (Math.PI / 2) * j + 0.34
    let m = mesh(s, new T.TorusGeometry(1.454, 0.023, 7, 24, 0.516), mat(tones[i], 1.2), 0, 0, 0)
    m.rotation.x = Math.PI / 2
  }
  return { root, base, prop, marker }
}

// Shared geometric parts for the mission consoles.
export {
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
  white,
  ink,
  titanium,
  steel,
}
