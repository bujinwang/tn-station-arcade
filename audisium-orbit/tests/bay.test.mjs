import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3 } from '../dist/vendor/three.module.min.js'
import { modules, seeded } from '../dist/data.js'
import { buildBay, animateBay, instruments, menuModels } from '../dist/bay-models.js'
import { bayInfo, layout } from '../dist/bay.js'

test('All station forms and utility screens have model assignments', () => {
  const s = seeded()
  assert.equal(instruments.flat().length, 18)
  for (const [mi, m] of modules.entries())
    for (const [i, step] of m.steps.entries()) {
      s.module = mi
      s.station = i
      const info = bayInfo(step.name, s, '<select id="item">')
      assert.equal(info.model, instruments[mi][i])
      assert.equal(info.phase, 0)
      assert.equal(bayInfo(step.name, s, 'perform task').phase, 1)
    }
  for (const [name, model] of Object.entries(menuModels)) {
    assert.equal(bayInfo(name, s, '').model, model)
  }
  assert.equal(bayInfo('Step complete', s, '').phase, 2)
})
test('Rotated, active and resting equipment have valid geometry and lit parts', () => {
  for (const kind of new Set([...instruments.flat(), ...Object.values(menuModels)])) {
    const bay = buildBay(kind, 2)
    for (const t of [0, 1.6, 3.45]) {
      animateBay(bay, { t, spin: t, pulse: 0.7, progress: 0.5, scan: 0.54, turn: 0.45 })
      const box = new Box3().setFromObject(bay.root)
      assert.ok(box.min.x > -2 && box.max.x < 2 && box.max.y > 1 && box.max.y < 2.6, kind)
      assert.equal(bay.meter.filter((x) => x.material === bay.c).length, 5)
    }
  }
})
test('Pressing controls changes equipment and reduced motion keeps the resting pose', () => {
  const scanner = buildBay('scanner', 2)
  animateBay(scanner, { t: 1, scan: 0.5 })
  assert.ok(scanner.parts.sheet.scale.y < 0.8)
  assert.equal(scanner.parts.sheet.children.length, 6)
  animateBay(scanner, { t: 5, scan: 0.85, reduced: true })
  assert.equal(scanner.parts.sheet.scale.y, 1)
  const keys = buildBay('keypad', 1)
  animateBay(keys, { control: 4, pulse: 1, progress: 0.75 })
  assert.ok(keys.parts.keys[4].position.z < keys.parts.keys[5].position.z)
  const prep = buildBay('folders', 1)
  animateBay(prep, { progress: 1 / 3 })
  assert.ok(prep.parts.folders[0].position.y > prep.parts.folders[1].position.y)
})
test('Projected work equipment fits both compact and desktop frames', () => {
  for (const [w, h] of [
    [154, 153],
    [204, 180],
    [640, 424],
    [761, 692],
    [440, 296],
    [670, 900],
  ]) {
    const { x, y, u } = layout(w, h)
    assert.ok(x - 1.78 * u >= 0 && x + 1.78 * u <= w)
    assert.ok(y - 2.21 * u >= 0 && y + 0.96 * u <= h)
  }
})
