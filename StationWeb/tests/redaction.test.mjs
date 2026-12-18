import test from 'node:test'
import assert from 'node:assert/strict'
import { samples } from '../dist/samples.js'
import { areas, model, command, canSave } from '../dist/redaction.js'

test('Eight independent items require every target and a review before export', () => {
  const m = model()
  assert.equal(samples.length, 8)
  for (const [j, file] of samples.entries()) {
    command(m, 'file:' + j)
    for (const [k] of file.tags.entries()) {
      assert.equal(command(m,'preview'),'flag')
      assert(!canSave(m))
      command(m, 'mask:' + k)
    }
    assert(!canSave(m))
    command(m,'preview')
    assert(canSave(m))
    command(m,'preview')
    command(m,'mask:0')
    assert(!canSave(m))
    command(m,'reset')
    assert.equal(m.flags[j],0)
  }
})

test('Face, plate and badge targets stay in frame and have matching imagery', () => {
  for (const i of [6, 7]) {
    const s = samples[i]
    assert.equal(s.track.length, 108)
    assert.equal(s.track.length,s.frames.length)
    assert(s.masked.startsWith('data:video/mp4;base64,'))
    for(let n=0;n<s.frames.length;n++){
      assert(s.frames[n].startsWith('data:image/webp;base64,'))
      for(const [x,y,w,h] of areas(i,n))
        assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=960&&y+h<=540)
    }
    assert.notDeepEqual(areas(i,0),areas(i,55))
  }
})

test('Seeking, replay, file changes and inactive targets', () => {
  const m=model()
  command(m,'file:6')
  command(m,'play')
  assert(m.playing)
  command(m,'seek:147')
  assert(!m.playing)
  assert.equal(m.frame,107)
  command(m,'play')
  assert.equal(m.frame,0)
  command(m,'mask:1')
  command(m,'file:3')
  assert(!m.playing)
  assert(!m.flags[3])
  command(m,'file:6')
  assert.equal(m.flags[6],2)
  assert.equal(command(m,'mask:2'),'flag')
  assert(!canSave(m))
})
