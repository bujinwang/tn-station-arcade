import test from 'node:test'
import assert from 'node:assert/strict'
import { seeded, modules, queue, advance, limit, importLegacyWorkspaces } from '../dist/data.js'
import { positions } from '../dist/world.js'
import { buildStation, robot } from '../dist/models.js'
import { play, unlock, volume } from '../dist/sound.js'
import { Box3 } from '../dist/vendor/three.module.min.js'
for (const [mod, m] of modules.entries())
  test(m.name + ' has a full path through its stations', () => {
    const state = seeded(),
      r = queue(state, mod, 0)[0]
    for (const [i, step] of m.steps.entries()) {
      assert.ok(queue(state, mod, i).includes(r))
      assert.ok(step.route.startsWith('/modules/'))
      const change = advance(state, r)
      assert.equal(change.from, i)
      assert.equal(change.to, i + 1)
      assert.equal(change.xp, 25)
      assert.ok(!queue(state, mod, i).includes(r))
    }
    assert.equal(state.xp, 620 + 25 * m.steps.length)
    assert.throws(() => advance(state, r))
  })
test('QC can return a folder for rescanning. Earlier stages cannot earn duplicate XP.', () => {
  const s = seeded(),
    r = queue(s, 0, 2)[0]
  advance(s, r)
  advance(s, r)
  advance(s, r, 2, 'Rescan')
  assert.equal(r.stage, 2)
  assert.equal(r.issue, 'Rescan')
  assert.equal(advance(s, r).xp, 0)
  assert.equal(r.issue, '')
  assert.equal(advance(s, r).xp, 0)
  assert.equal(advance(s, r).xp, 25)
  assert.equal(s.log.length, 6)
  assert.equal(s.xp, 695)
})
test('Invalid rework and hidden QC cannot be completed', () => {
  const s = seeded()
  s.prefs.participant = true
  for (let m of [0, 1]) {
    assert.equal(limit(s, m), 4)
    const r = queue(s, m, 3)[0]
    for (const invalid of [3, -1, NaN, 4]) assert.throws(() => advance(s, r, invalid))
    advance(s, r)
    assert.equal(r.stage, 4)
    assert.throws(() => advance(s, r))
  }
})
test('Phone, tablet and desktop layouts leave room for the title and action panel', () => {
  for (let [w, h] of [
    [320, 623],
    [390, 740],
    [768, 700],
    [1024, 670],
    [1366, 702],
    [1440, 820],
    [1920, 1000],
  ]) {
    for (let n of [2, 3, 4, 5]) {
      const result = positions(w, h, n)
      assert.equal(result.length, n)
      for (let { x, y, u } of result) {
        assert.ok(x - u * 1.57 > 0 && x + u * 1.57 < w)
        assert.ok(y - 1.85 * u > 55)
        assert.ok(y + 1.28 * u < h - 110)
      }
    }
  }
})
test('Every prop has finite mesh bounds', () => {
  for (let item of [
    ...modules.flatMap((m) => m.steps.map((s, i) => buildStation(i, s.model, m.code === 'FD').root)),
    robot(),
  ]) {
    const b = new Box3().setFromObject(item)
    assert.ok(b.max.y > 1 && b.max.y < 2.5)
    assert.ok(b.min.x > -2 && b.max.x < 2)
  }
})
test('Sound cues schedule short notes, support mute, and need no audio files', () => {
  let starts = 0,
    stops = 0,
    level
  class AudioContext {
    state = 'running'
    currentTime = 0
    createGain() {
      return {
        connect() {},
        gain: {
          setTargetAtTime(x) {
            level = x
          },
          setValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
      }
    }
    createOscillator() {
      return {
        frequency: {},
        connect() {},
        start() {
          assert.ok(Number.isFinite(this.frequency.value))
          starts++
        },
        stop() {
          stops++
        },
      }
    }
  }
  globalThis.window = { AudioContext }
  unlock()
  let p = seeded().prefs
  for (let note of [
    'tap',
    'page',
    'move',
    'choose',
    'open',
    'qr',
    'complete',
    'level',
    'back',
    'flag',
    'scan',
    'charge',
    'slot',
    'lift',
  ])
    play(p, note, 2)
  assert.ok(starts > 20)
  assert.equal(starts, stops)
  const prev = starts
  p.sound = false
  volume(p)
  play(p, 'complete')
  assert.equal(level, 0)
  assert.equal(starts, prev)
})


test('Only the four operator workflows and both quality control stations are present', () => {
  assert.deepEqual(modules.map((m) => m.code), ['TNDS', 'FD', 'DataEntry', 'Bodycam'])
  assert.deepEqual(modules.map((m) => m.steps.length), [5, 5, 2, 3])
  assert.equal(modules[0].steps[4].name, 'Quality Control')
  assert.equal(modules[1].steps[4].name, 'Quality Control')
})

test('Older saved work keeps its queue, preferences, progress and duplicate XP protection', () => {
  const old = {
    ...seeded(), xp: 895, module: 4, station: 1,
    rows: [{ mod: 2 }, { mod: 3, id: 117, stage: 1 }, { mod: 4, id: 118, stage: 1 }],
    log: [{ mod: 2 }, { mod: 4, id: 118, from: 1, ok: true }],
  }
  old.prefs.sound = false
  const result = importLegacyWorkspaces(old)
  assert.equal(result.rows.length, 2)
  assert.equal(result.log.length, 1)
  assert.equal(queue(result, 2, 1)[0].id, 117)
  const ticket = queue(result, result.module, result.station)[0]
  assert.equal(ticket.id, 118)
  assert.equal(advance(result, ticket).xp, 0)
  assert.equal(result.xp, 895)
  assert.equal(result.prefs.sound, false)
  assert.equal(old.rows[2].mod, 4)
  const fallback = importLegacyWorkspaces({ ...old, module: 2 })
  assert.equal(fallback.module, 0)
  assert.equal(fallback.station, 3)
})
