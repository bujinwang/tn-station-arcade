// Run only against the project's own trusted offline build. Simulate DOM input without a browser.
import { parseHTML } from 'linkedom/worker'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const html = readFileSync(process.argv[2] || 'Station-Arcade.html', 'utf8')
let { document, window } = parseHTML(html)
const { createCanvas, Image } = createRequire(import.meta.url)('@napi-rs/canvas')
let state
let hoverNotes = 0,
  masterLevel = 0
const frequencies = [], notes = []
const blocked = process.env.AUDIO_SUSPENDED === '1'
let allowAudio = !blocked, contexts = 0

window.AudioContext = class {
  currentTime = 0
  state = blocked ? 'suspended' : 'running'
  constructor() { contexts++ }
  async resume() {
    if (!allowAudio) return
    this.state = 'running'
    this.onstatechange?.()
  }
  createGain() {
    return {
      connect() {},
      gain: {
        setTargetAtTime(v) {
          masterLevel = v
        },
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        exponentialRampToValueAtTime() {},
      },
    }
  }
  createOscillator() {
    let isHover = false
    return {
      connect() {},
      start() { if (!isHover) notes.push(this.frequency.value) },
      frequency: {
        setValueAtTime(v) {
          frequencies.push(v)
        },
        linearRampToValueAtTime(v) {
          frequencies.push(v)
          isHover = true
        },
      },
      stop(t) {
        if (isHover) {
          assert.equal(t, 0.08)
          hoverNotes++
        }
      },
    }
  }
}
globalThis.localStorage = {
  getItem: () => null,
  setItem: (k, v) => {
    state = JSON.parse(v)
  },
}
globalThis.document = document
globalThis.window = window
globalThis.matchMedia = () => ({ matches: true })
globalThis.requestAnimationFrame = () => 1
globalThis.cancelAnimationFrame = () => {}
globalThis.ResizeObserver = class {
  observe() {}
  disconnect() {}
}
const $ = (id) => document.getElementById(id)
let orig = document.createElement.bind(document)
document.createElement = (tag, ...attrs) =>
  tag === 'canvas' ? createCanvas(100, 100) : orig(tag, ...attrs)
Object.defineProperties($('world'), { clientWidth: { value: 1280 }, clientHeight: { value: 720 } })
Object.defineProperties($('holo'), { clientWidth: { value: 416 }, clientHeight: { value: 368 } })
for (let el of document.querySelectorAll('canvas')) {
  let c = createCanvas(1280, 720)
  el.getContext = (k) => (k === '2d' ? c.getContext('2d') : null)
}
Object.defineProperties(window.HTMLElement.prototype, {
  clientWidth: {
    get() {
      return this.classList.contains('scan-key')
        ? 240
        : this.parentElement?.id === 'stationRail'
          ? 78
          : 500
    },
  },
  clientHeight: {
    get() {
      return this.classList.contains('qr-tag') ? 113 : 76
    },
  },
})
const native = new WeakMap()
window.HTMLCanvasElement.prototype.getContext = function (kind) {
  if (kind !== '2d') return null
  if (!native.has(this)) native.set(this, createCanvas(this.width, this.height))
  return native.get(this).getContext('2d')
}
const locker = $('locker')
locker.showModal = () => (locker.open = true)
locker.close = () => (locker.open = false)
const panel = $('panel')
panel.getBoundingClientRect = () => ({ left: 0, right: 1280, top: 0, bottom: 720 })
panel.showModal = () => (panel.open = true)
panel.close = () => (panel.open = false)
const cases = $('caseReview')
cases.showModal = () => (cases.open = true)
cases.close = () => {
  cases.open = false
  cases.dispatchEvent(new window.Event('close'))
}
globalThis.Image = Image

assert(!html.includes('<script type="module"'))
assert(!html.includes('href="./style.css"'))
const program = html.split('<script>')[1].split('</script>')[0]
new Function(program)()
const b = (t) => {
  let el = [...panel.querySelectorAll('button')].find((a) => a.textContent.trim().startsWith(t))
  assert.ok(el, t + ' missing in ' + panel.textContent)
  el.click()
}
const check = () => {
  for (let el of panel.querySelectorAll('input[type=checkbox]')) {
    el.checked = true
    el.onchange()
  }
}
function qr() {
  b('Simulate QR scan')
}
function jump(i) {
  document.querySelector('[data-station="' + i + '"]').click()
}
console.log('Initial map:', $('labels').textContent, $('dock').textContent)
assert.equal(state.station, 3)
function pointerOver(target, pointerType = 'mouse', buttons = 0) {
  const event = new window.Event('pointerover', { bubbles: true })
  Object.assign(event, { pointerType, buttons })
  target.dispatchEvent(event)
}
const delayHover = () => new Promise((r) => setTimeout(r, 125))
assert.equal(contexts, 1)
assert.equal($('baySound').title, 'Mute sound')
assert(!html.includes('Start sound'))
if (blocked) {
  pointerOver($('bayMotion'))
  assert.equal(hoverNotes, 0)
  assert.deepEqual(notes, [])
  allowAudio = true
  $('simulateQR').dispatchEvent(new window.Event('pointerdown', { bubbles: true }))
  assert.deepEqual(notes, [])
  // The hover controller intentionally ignores motion just after a press.
  await delayHover()
} else {
  assert.deepEqual(notes, [196, 392, 494])
}
assert.equal(contexts, 1)
pointerOver($('simulateQR'))
pointerOver($('simulateQR').querySelector('canvas'))
assert.equal(hoverNotes, 1)
assert.deepEqual(frequencies, [740, 1110])
assert.equal(masterLevel, 0.4)
pointerOver($('bayMotion'))
assert.equal(hoverNotes, 1)
await delayHover()
pointerOver($('holo').querySelector('canvas'))
assert.equal(hoverNotes, 2)
await delayHover()
pointerOver($('leaveBay'), 'touch')
pointerOver($('leaveBay'), 'mouse', 1)
assert.equal(hoverNotes, 2)
pointerOver($('qr'))
pointerOver(panel.querySelector('.reader'))
assert.equal(hoverNotes, 3)
$('baySound').click()
await delayHover()
pointerOver($('leaveBay'))
assert.equal(hoverNotes, 3)
assert.equal(masterLevel, 0)
$('baySound').click()
pointerOver($('stationRail').querySelector('button'))
assert.equal(hoverNotes, 4)
console.log(
  blocked ? 'Automatic first input recovery OK' : 'Audible startup and hover before first click OK',
)

const control = k => cases.querySelector('[data-key="' + k + '"]')
const waitForArt = async () => {
  for(let n=0; n<80 && !control('area:0'); n++) await new Promise(r=>setTimeout(r,25))
  assert(control('area:0'))
}
const downloads=[]
const makeElement=document.createElement
document.createElement=(tag,...args)=>{
  const el=makeElement(tag,...args)
  if(tag==='a')el.click=()=>downloads.push([el.download,el.href.slice(0,20)])
  return el
}
assert(cases.open)
await waitForArt()
assert(control('preview').disabled)
for(const k of ['area:0','mask:1','mask:2','preview','save'])control(k).click()
assert.deepEqual(downloads[0],['eps1-masked.png','data:image/png;base6'])
control('group:1').click()
await waitForArt()
assert(control('mask:0').getAttribute('aria-label')==='Client name')
control('group:2').click()
await waitForArt()
for(const k of ['play','mask:0','mask:1','preview','save'])control(k).click()
assert.deepEqual(downloads[1],['parking-masked.mp4','data:video/mp4;base6'])
control('next').click()
await waitForArt()
assert.equal(control('mask:1').getAttribute('aria-label'),'Visitor badge')
control('exit').click()
assert(!cases.open)
$('redactBay').click()
assert(cases.open)
control('exit').click()
document.createElement=makeElement
assert.equal(state.station,3)
console.log('Redaction, PNG and MP4 download actions, and return to work OK')
$('bayMotion').click()
assert.equal(state.prefs.motion, false)
panel.querySelector('.qr-tag').click()
assert.equal($('qr').readOnly, true)
$('item').parentElement.querySelector('.after').click()
await new Promise((r) => setTimeout(r, 510))
assert.equal($('item').value, '130')
assert.equal($('qr').value, '')
$('item').parentElement.querySelector('.prior').click()
panel.querySelector('.qr-tag').click()
await new Promise((r) => setTimeout(r, 510))
assert(panel.textContent.includes('Page 2 of 3'))
$('bayMotion').click()
$('leaveBay').click()
$('start').click()
console.log('Normal motion, tap to scan and pending scan cancellation OK')
assert.equal($('panelTitle').textContent, 'Verification')
assert.equal($('item').value, '120')
assert.equal(panel.querySelector('.qr-tag').dataset.code, 'DEMO_B120_F01_DOC')
assert(panel.textContent.includes('4 waiting'))
assert(panel.textContent.includes('saved'))
const fieldKey = (id, name) => $(id).parentElement.querySelector('.' + name)
const rail = (i) => $('stationRail').querySelectorAll('button')[i].click()
fieldKey('item', 'after').click()
assert.equal($('item').value, '130')
fieldKey('item', 'prior').click()
assert.equal($('item').value, '120')
fieldKey('item', 'choose').click()
assert(locker.open)
assert.equal(locker.querySelectorAll('button.loot').length, 4)
locker.querySelectorAll('button.loot')[2].click()
assert(!locker.open)
assert.equal($('item').value, '131')
rail(4)
assert.equal($('order').value, 'ORD-480')
assert.equal($('item').value, '140')
assert(panel.textContent.includes('3 waiting'))
fieldKey('cust', 'after').click()
assert.equal($('cust').value, 'Finch & Quill Law')
assert.equal($('order').value, 'ORD-483')
assert.equal($('item').value, '143')
assert(panel.textContent.includes('2 waiting'))
fieldKey('cust', 'prior').click()
assert.equal($('cust').value, 'EPS training')
assert.equal($('item').value, '140')
fieldKey('order', 'after').click()
assert.equal($('item').value, '141')
fieldKey('order', 'prior').click()
assert.equal($('item').value, '140')
fieldKey('item', 'after').click()
assert.equal($('item').value, '142')
fieldKey('item', 'choose').parentElement.onkeydown({ key: 'ArrowLeft', preventDefault() {} })
assert.equal($('item').value, '140')
fieldKey('item', 'choose').parentElement.onkeydown({ key: 'ArrowRight', preventDefault() {} })
assert.equal($('item').value, '142')
assert.equal(panel.querySelector('.qr-tag').dataset.code, 'DEMO_B142_F01_DOC')
$('qr').value = 'demo_b142_f01_doc'
b('Submit code')
assert(panel.textContent.includes('Page 1 of 3'))
$('leaveBay').click()
jump(3)
$('start').click()
const tag = panel.querySelector('.qr-tag')
panel.querySelector('.reader').getBoundingClientRect = () => ({
  left: 50,
  top: 450,
  right: 440,
  bottom: 514,
})
tag.onpointerdown({ button: 0, pointerId: 1, clientX: 120, clientY: 260 })
tag.onpointermove({ pointerId: 1, clientX: 132, clientY: 475 })
tag.onpointerup({ pointerId: 1, clientX: 132, clientY: 475 })
assert(panel.textContent.includes('Page 2 of 3'))
assert.equal(panel.querySelectorAll('.chip.checked').length, 1)
panel.querySelectorAll('.chip')[2].click()
assert(panel.textContent.includes('Page 3 of 3'))
$('leaveBay').click()
console.log(
  'Verification & QC control deck, choices, order filtering, manual code, tag drop, saved state and review chips OK',
)
jump(2)
assert.equal(state.station, 2)
$('controls').click()
assert.equal(panel.dataset.model, 'gamepad')
b('Got it')
$('profile').click()
assert.equal(panel.dataset.model, 'pilot')
b('Settings')
assert.equal(panel.dataset.model, 'gyro')
b('Done')
$('nav').querySelector('[data-page="1"]').click()
assert.equal(panel.dataset.model, 'clock')
b('Scanning')
$('start').click()
assert.equal(panel.dataset.model, 'scanner')
$('turnRight').click()
$('turnLeft').click()
$('bayMotion').click()
assert.equal(state.prefs.motion, false)
$('bayMotion').click()
assert.equal(state.prefs.motion, true)
const touch = (kind, x) => {
  const e = new window.Event(kind, { bubbles: true })
  Object.assign(e, { button: 0, clientX: x, clientY: 156 })
  $('holo').dispatchEvent(e)
}
touch('pointerdown', 100)
touch('pointermove', 177)
touch('pointerup', 177)
assert($('qr'))
touch('pointerdown', 100)
touch('pointerup', 100)
assert($('runScan'))
$('leaveBay').click()
console.log('Utility screens, motion, drag and tap OK')
$('start').click()
$('qr').value = 'invalid'
b('Submit code')
assert($('err').textContent)
qr()
b('Start scan')
await new Promise((resolve) => setTimeout(resolve, 1100))
b('Send to verification')
assert.equal(state.xp, 645)
b('Open Verification')
qr()
b('Report error')
b('Send for rework')
b('Open Scanning')
qr()
b('Start scan')
await new Promise((resolve) => setTimeout(resolve, 1100))
b('Send to verification')
assert.equal(state.xp, 645)
b('Open Verification')
qr()
for (let j = 0; j < 3; j++) b('Confirm page')
b('Finish review')
b('Open Quality Control')
qr()
for (let j = 0; j < 3; j++) b('Confirm page')
b('Approve')
b('Back to map')
console.log('Scan, report, rescan, verification, QC:', state.xp, state.log.length)
jump(0)
$('start').click()
qr()
b('Generate cover')
check()
b('Covers placed')
b('Open Preparation')
qr()
check()
b('Fully prepped')
b('Back to map')
$('settings').click()
$('participant').checked = true
$('participant').onchange({ target: $('participant') })
b('Done')
assert.equal($('labels').children.length, 4)
$('module').click()
b('Film Digitization')
assert.equal(state.module, 1)
jump(0)
$('start').click()
qr()
b('Generate cover')
check()
b('Covers placed')
b('Open Preparation')
qr()
check()
b('Fully prepped')
b('Open Scanning')
qr()
b('Start scan')
await new Promise((resolve) => setTimeout(resolve, 1100))
b('Send to processing')
b('Open Processing')
qr()
for (let j = 0; j < 3; j++) b('Confirm frame')
b('Finish review')
assert(!panel.textContent.includes('Open Quality Control'))
b('Back to map')
$('module').click()
assert.equal(panel.querySelectorAll('.nav-row').length, 4)
for (const name of ['Document Digitization', 'Film Digitization', 'Data Entry', 'Body Cam'])
  assert(panel.textContent.includes(name))
b('Data Entry')
$('start').click()
b('Open item')
check()
b('Import sample')
b('Open Enter marks')
b('Open item')
for (let [id, v] of [100, 7, 8, 4].entries()) $('mark' + id).value = String(v)
b('Save marks')
b('Back to map')
$('module').click()
b('Body Cam')
$('start').click()
b('Open item')
fieldKey('match', 'prior').click()
b('Import sample')
b('Open Cases')
b('Open item')
fieldKey('match', 'prior').click()
b('Link case')
b('Open Statistics')
b('Open item')
check()
b('Finish review')
b('Back to map')
$('level').click()
b('Activity')
b('Error reports')
b('Active queue')
panel.querySelector('.tool').click()
console.log('All workspaces and progress tabs OK. XP:', state.xp, 'Activity:', state.log.length)

$('module').click()
b('Document Digitization')
$('level').click()
b('Intake')
b('Receive box')
assert(panel.textContent.includes('Folder 200'))
panel.querySelector('.tool').click()
$('view').click()
assert(!$('list').hidden)
$('view').click()
assert($('list').hidden)
$('settings').click()
b('Reset simulation')
b('Reset simulation')
assert.equal(state.xp, 620)
$('level').click()
b('Active folders')
assert.equal(panel.dataset.model, 'folders')
$('leaveBay').click()
console.log('Intake, list toggle, participant mode and reset OK')
