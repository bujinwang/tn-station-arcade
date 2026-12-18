import test from 'node:test'
import assert from 'node:assert/strict'

let sequence = 0
async function session(initial, prefs = { sound: true, volume: 40 }) {
  const { startAudio, play } = await import('../dist/sound.js?' + (++sequence))
  const root = new EventTarget()
  const state = { contexts: 0, notes: [], allowed: false, prefs, root }
  globalThis.window = {
    AudioContext: class {
      currentTime = 0
      state = initial
      constructor() {
        state.contexts++
        if (initial === 'unavailable') throw new Error('Unavailable')
        state.context = this
      }
      async resume() {
        if (!state.allowed) throw new Error('Autoplay denied')
        this.state = 'running'
        this.onstatechange?.()
      }
      createGain() {
        return {
          connect() {},
          gain: {
            setTargetAtTime() {},
            setValueAtTime() {},
            exponentialRampToValueAtTime() {},
            linearRampToValueAtTime() {},
          },
        }
      }
      createOscillator() {
        return {
          connect() {},
          frequency: {
            setValueAtTime(v) { this.value = v },
            linearRampToValueAtTime() {},
          },
          start() { state.notes.push(this.frequency.value) },
          stop() {},
        }
      }
    },
  }
  startAudio(root, () => prefs)
  state.hover = () => play(prefs, 'hover')
  return state
}

test('A delayed autoplay grant plays the entrance once and recovers from interruption', async () => {
  const s = await session('suspended')
  s.hover()
  assert.deepEqual(s.notes, [])
  s.allowed = true
  await s.context.resume()
  s.context.state = 'interrupted'
  s.root.dispatchEvent(new Event('pointerdown'))
  s.hover()
  assert.deepEqual(s.notes, [196, 392, 494, 740])
  assert.equal(s.contexts, 1)
})

test('Mute and zero volume survive startup', async () => {
  for (const p of [{ sound: false, volume: 40 }, { sound: true, volume: 0 }]) {
    const s = await session('running', p)
    s.root.dispatchEvent(new Event('click'))
    s.hover()
    assert.equal(s.contexts, 0)
    assert.deepEqual(s.notes, [])
  }
})

test('A missing audio device leaves controls available', async () => {
  const s = await session('unavailable')
  s.hover()
  assert.deepEqual(s.notes, [])
})

for (const event of ['pointerdown', 'keydown', 'touchend', 'click']) {
  test('Blocked autoplay recovers on ' + event + ' without replaying stale sounds', async () => {
    const s = await session('suspended')
    s.hover()
    s.hover()
    s.allowed = true
    s.root.dispatchEvent(new Event(event))
    assert.deepEqual(s.notes, [])
    s.hover()
    assert.deepEqual(s.notes, [740])
    assert.equal(s.contexts, 1)
  })
}
