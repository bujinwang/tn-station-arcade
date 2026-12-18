import { deck, readerMarkup } from './deck.js'
import { createBay, bayInfo } from './bay.js'
import { modules, seeded, advance, record, queue, limit, customers, customerRows } from './data.js'
import { icon as I } from './icons.js'
import { unlock, play, volume } from './sound.js'
import { accents } from './models.js'
import { createWorld } from './world.js'

const $ = (id) => document.getElementById(id)
const key = 'audisium.arcade.demo.v3'
let fresh = true,
  state = seeded(),
  local = true,
  listMode = false,
  noticeTimer,
  busy = false,
  timer,
  activePage = '',
  handlers = []
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved?.rows && saved.prefs) {
    state = saved
    fresh = false
  }
} catch {
  local = false
}
const launchParams = new URLSearchParams(window.location?.search || '')
const initialModule = modules.findIndex((m) => m.code === launchParams.get('workspace'))
if (initialModule >= 0 && initialModule !== state.module) {
  state.module = initialModule
  state.station = initialModule < 2 ? 2 : 0
}
if (launchParams.get('view') === 'participant') state.prefs.participant = true
const walkthrough = fresh && !launchParams.has('workspace') && !launchParams.has('map')
if (walkthrough) {
  // Match the partially checked sample from the Verification walkthrough.
  const saved = state.rows.find((row) => row.mod === 0 && row.id === 120)
  Object.assign(saved, { stage: 3, checks: [1], format: 'Rapid scanner' })
  state.station = 3
}
const prefs = () => state.prefs
const m = () => modules[state.module],
  steps = () => m().steps.slice(0, limit(state, state.module))
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
const reduced = () => prefs().motion ?? motionQuery.matches
const playCue = (name, n = 0) => play(prefs(), name, n)
const panel = $('panel')
const world = createWorld($('world'), reduced)
const bay = createBay($('holo'), reduced)
const arcade = deck({ panel, reduced, sound: playCue, pulse: (name) => bay.signal(name) })
motionQuery.addEventListener?.('change', () => {
  soundUI()
  world.refresh()
  bay.refresh()
})
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    local = false
  }
}
function toast(text) {
  clearTimeout(noticeTimer)
  $('notice').textContent = text
  $('notice').classList.add('show')
  noticeTimer = setTimeout(() => $('notice').classList.remove('show'), 1900)
}
document.addEventListener(
  'pointerdown',
  () => {
    if (prefs().sound) unlock()
  },
  { capture: true },
)
document.addEventListener(
  'keydown',
  () => {
    if (prefs().sound) unlock()
  },
  { capture: true },
)
function nav() {
  $('nav').innerHTML = [
    ['map', 'Station map'],
    ['calendar-days', 'Schedule'],
    ['chart-column', 'Progress'],
  ]
    .map(
      ([icon, text], i) =>
        '<button data-page="' +
        i +
        '" class="' +
        (activePage === text || (!activePage && i === 0) ? 'active' : '') +
        '">' +
        I(icon, 20) +
        text +
        '</button>',
    )
    .join('')
}
$('nav').onclick = (e) => {
  const b = e.target.closest('button')
  if (!b) return
  playCue('tap')
  ;[() => toggleView(false), schedule, progress][+b.dataset.page]()
}
document.querySelector('.brand').onclick = (e) => {
  e.preventDefault()
  toggleView(false)
}
function soundUI() {
  $('sound').innerHTML = I(prefs().sound && prefs().volume ? 'volume-2' : 'volume-x', 22)
  $('sound').title = prefs().sound && prefs().volume ? 'Mute sound' : 'Enable sound'
  $('sound').setAttribute('aria-label', $('sound').title)
  document.documentElement.classList.toggle('quiet', reduced())
  $('baySound').innerHTML = $('sound').innerHTML
  $('baySound').title = $('sound').title
  $('baySound').setAttribute('aria-label', $('sound').title)
  $('bayMotion').innerHTML = I(reduced() ? 'play' : 'pause', 18)
  $('bayMotion').title = reduced() ? 'Resume motion' : 'Reduce motion'
  $('bayMotion').setAttribute('aria-label', $('bayMotion').title)
}
function soundToggle() {
  unlock()
  if (!prefs().volume) {
    prefs().volume = 40
    prefs().sound = true
  } else prefs().sound = !prefs().sound
  volume(prefs())
  soundUI()
  save()
  playCue('choose', 2)
}
$('sound').onclick = () => {
  soundToggle()
  toast(prefs().sound ? 'Sound on' : 'Sound muted')
}
$('settings').innerHTML = I('settings', 22)
$('settings').onclick = () => {
  playCue('tap')
  settings()
}
$('controls').innerHTML = I('keyboard', 20) + 'Controls'
$('controls').onclick = () => {
  playCue('tap')
  controls()
}
$('profile').onclick = () => {
  playCue('tap')
  profile()
}
$('level').onclick = () => {
  playCue('tap')
  progress()
}
$('module').onclick = () => {
  playCue('tap')
  workspaces()
}
$('view').onclick = () => {
  playCue('tap')
  toggleView(!listMode)
}
function toggleView(list) {
  listMode = list
  $('list').hidden = !list
  $('labels').hidden = list
  for (let c of [...$('world').querySelectorAll('canvas')].slice(1)) c.hidden = list
  $('view').innerHTML = I(list ? 'map' : 'list', 19) + (list ? '3D map' : 'List view')
  world.enable(!list && !panel.open)
}
function meter() {
  const total = state.xp % 1000
  $('level').innerHTML =
    '<svg class="medal" width="43" height="43" viewBox="0 0 50 50" aria-hidden="true"><defs><linearGradient id="gold" x2=".1" y2="1"><stop stop-color="#fff9b9"/><stop offset=".36" stop-color="#ffdc62"/><stop offset="1" stop-color="#ff9a26"/></linearGradient></defs><path d="M23 6q2-4 4 0l5.2 10.9 12 1.7q4.2.7 1.2 3.8l-8.6 8.4 2 11.9q.7 4.4-3.2 2.3L25 39.3 14.4 45q-3.9 2.1-3.2-2.3l2-11.9-8.6-8.4q-3-3.1 1.2-3.8l12-1.7z" fill="url(#gold)" stroke="#ffca61" stroke-width="1.6"/><path d="m25 6 1 21-13 15 2-12-9-9 13-2z" fill="#fffab4" opacity=".46"/><path d="m26 27 18-6-9 9 2 12z" fill="#f99523" opacity=".6"/></svg><span class="meter"><span class="meter-head">Level ' +
    (4 + Math.floor(state.xp / 1000)) +
    '<small>' +
    total +
    ' / 1,000 XP</small></span><span class="track"><i style="width:' +
    total / 10 +
    '%"></i></span></span>'
}
function renderMap() {
  soundUI()
  nav()
  meter()
  if (state.station >= steps().length) state.station = 0
  $('workspace-label').innerHTML = I('layers', 16) + m().code + ' · Practice'
  $('module').innerHTML = m().name + I('chevron-down', 24)
  $('labels').innerHTML = steps()
    .map(
      (s, i) =>
        '<button class="station" data-station="' +
        i +
        '" aria-label="' +
        (i + 1) +
        ' ' +
        s.name +
        '" style="--accent:' +
        accents[i] +
        '"><span class="station-name"><span class="num">' +
        (i + 1) +
        '</span>' +
        s.name +
        '</span></button>',
    )
    .join('')
  $('list').innerHTML = steps()
    .map(
      (s, i) =>
        '<button class="entry" data-station="' +
        i +
        '" style="--accent:' +
        accents[i] +
        '"><span class="symbol">' +
        I(s.icon, 23) +
        '</span><span><strong>' +
        s.name +
        '</strong><small>' +
        queue(state, state.module, i).length +
        ' waiting · ' +
        s.desc +
        '</small></span><span class="num">' +
        (i + 1) +
        '</span></button>',
    )
    .join('')
  world.update(steps(), state.station, state.module === 1, state.module)
  select(state.station, false)
  toggleView(listMode)
}
function select(i, cue = true) {
  if (!steps()[i]) return
  if (cue) playCue('choose', i)
  state.station = i
  save()
  let s = steps()[i]
  document.querySelectorAll('[data-station]').forEach((b) => {
    const current = +b.dataset.station === i
    b.classList.toggle('selected', current)
    b.classList.toggle('active', current)
    b.setAttribute('aria-pressed', String(current))
  })
  world.choose(i)
  $('dock').style.setProperty('--accent', accents[i])
  $('dock').innerHTML =
    '<span class="symbol">' +
    I(s.icon, 31) +
    '</span><div class="inner" aria-live="polite"><strong>' +
    s.name +
    '</strong><p>' +
    s.desc +
    '</p></div><button id="start" class="primary">' +
    I('play', 17) +
    'Start station<kbd>Enter</kbd></button>'
  $('start').onclick = launch
}
for (let host of [$('labels'), $('list')])
  host.onclick = (e) => {
    const b = e.target.closest('[data-station]')
    if (!b) return
    if (+b.dataset.station === state.station) launch()
    else select(+b.dataset.station)
  }
function launch() {
  playCue('open')
  station()
}
function bind(f) {
  handlers.push(f)
  return 'data-action="' + (handlers.length - 1) + '"'
}
function btn(label, f, style = 'secondary', attrs = '') {
  return '<button class="' + style + '" ' + bind(f) + ' ' + attrs + '>' + label + '</button>'
}
function row(icon, label, details, f, active = false) {
  return btn(
    '<span class="symbol mini" data-mini="' +
      icon +
      '"><canvas aria-hidden="true"></canvas>' +
      '</span><span>' +
      label +
      (details ? '<small>' + details + '</small>' : '') +
      '</span>' +
      I(active ? 'check' : 'chevron-right', 18),
    f,
    'nav-row' + (active ? ' active' : ''),
  )
}
const actions = (...buttons) => '<div class="actions">' + buttons.join('') + '</div>'
const stack = (...items) => '<div class="stack">' + items.join('') + '</div>'
const tag = (text, c = '') => '<span class="tag ' + c + '">' + text + '</span>'
const field = (id, label, values, sel = '') => {
  const options = values
    .map((v, j) => {
      const [key, name] = Array.isArray(v) ? v : [v, v]
      const selected = sel === '' ? j === 0 : String(sel) === String(key)
      return '<option value="' + key + '" ' + (selected ? 'selected' : '') + '>' + name + '</option>'
    })
    .join('')
  const controls =
    values.length > 1
      ? '<button class="choose" type="button" aria-haspopup="dialog"></button>' +
        '<button class="prior" type="button" aria-label="Previous ' +
        label.toLowerCase() +
        '"></button>' +
        '<button class="after" type="button" aria-label="Next ' +
        label.toLowerCase() +
        '"></button>'
      : '<span class="choose sr-text"></span>'
  return (
    '<div class="cartridge" tabindex="-1"><select hidden id="' +
    id +
    '" aria-label="' +
    label +
    '">' +
    options +
    '</select>' +
    '<canvas aria-hidden="true"></canvas>' +
    controls +
    '</div>'
  )
}
const err = '<div class="error" role="alert" id="err"></div>'
const failure = (t) => {
  $('err').textContent = t
  bay.signal('error')
  $('err').scrollIntoView?.({ block: 'nearest' })
  playCue('flag')
}
const back = () => btn('Back to map', close)
const bayPanels = {
  'Operator profile': ['user-round', 'Training profile'],
  Settings: ['settings-2', 'Operator preferences'],
  'Reset simulation?': ['rotate-ccw', 'Confirm reset'],
  Controls: ['gamepad-2', 'Keyboard & movement'],
  'My schedule': ['calendar-days', 'Shift plan'],
  'My progress': ['chart-column', 'Mission log'],
  'Active folders': ['folder-open', 'Work queue'],
  'Receive a box': ['package', 'Box intake'],
  'Choose workspace': ['layers', 'Workspaces'],
  'Report an issue': ['flag', 'Return for rework'],
  'Step complete': ['trophy', 'Mission complete'],
  'Level up!': ['star', 'New level unlocked'],
  'Rework requested': ['flag', 'Report saved'],
}
const tasks = [
  ['Place covers', 'Prepare documents', 'Scan controls', 'Review pages', 'Final inspection'],
  ['Receive reel', 'Inspect film', 'Capture frames', 'Process film', 'Final inspection'],
  ['Run test', 'Check outcome', 'Close test run'],
  ['Import exam', 'Record marks'],
  ['Import records', 'Match evidence', 'Confirm totals'],
]
$('leaveBay').innerHTML = I('map', 18) + '<span>Station map</span><kbd>Esc</kbd>'
$('leaveBay').onclick = () => {
  playCue('back')
  close()
}
$('baySound').onclick = () => {
  soundToggle()
  if ($('audio')) {
    $('audio').checked = prefs().sound
    $('vol').value = prefs().volume
    $('volnum').textContent = prefs().volume + '%'
  }
  bay.signal('focus')
}
$('bayMotion').onclick = () => {
  prefs().motion = !reduced()
  if ($('still')) $('still').checked = prefs().motion
  save()
  soundUI()
  bay.refresh()
}
for (const [id, sign] of [
  ['turnLeft', -1],
  ['turnRight', 1],
]) {
  $(id).innerHTML = I('rotate-ccw', 18)
  $(id).onclick = () => {
    bay.rotate(sign * 0.542)
    playCue('move')
  }
}
let gripStart
const equipmentAction = () =>
  $('simulateQR') || (!busy && $('runScan')?.textContent === 'Start scan' ? $('runScan') : null)
function syncEquipment() {
  const target = equipmentAction()
  $('rotateHelp').textContent = target ? 'Tap to scan · Drag to rotate' : 'Drag to rotate'
  $('holo').setAttribute(
    'aria-label',
    target
      ? 'Activate to scan. Use left and right keys to rotate.'
      : 'Rotate model with left and right keys. Home resets the view.',
  )
  $('holo').setAttribute('role', target ? 'button' : 'group')
}
$('holo').addEventListener('pointerdown', (e) => {
  if (e.button === 0) gripStart = [e.clientX, e.clientY]
})
$('holo').addEventListener('pointercancel', () => {
  gripStart = null
})
$('holo').addEventListener('pointerup', (e) => {
  if (!gripStart) return
  let moved = Math.hypot(e.clientX - gripStart[0], e.clientY - gripStart[1])
  gripStart = null
  if (moved < 6 && e.button === 0) {
    const action = equipmentAction()
    if (action) action.click()
    else {
      playCue('move')
      bay.signal('focus')
    }
  }
})
$('holo').addEventListener('keydown', (e) => {
  if (!e.repeat && (e.key === 'Enter' || e.key === ' ') && equipmentAction()) {
    e.preventDefault()
    equipmentAction().click()
  }
})
panel.addEventListener('input', (e) => {
  const input = e.target
  if (input.type === 'number') {
    const fields = [...panel.querySelectorAll('input[type=number]')]
    bay.signal(
      'key',
      fields.filter((x) => x.value !== '').length / fields.length,
      Math.abs(Number(input.value)) || 0,
    )
    playCue('move')
  } else if (input.type === 'range') bay.signal('focus', +input.value / 100)
  else if (input.id === 'qr') bay.signal('key', Math.min(0.99, input.value.length / 17))
})
function show(title, content, eyebrow = 'Simulation', active = '', details = {}) {
  activePage = active
  nav()
  world.enable(false)
  const info = bayInfo(title, state, content)
  const currentStep = steps()[state.station]
  const [icon, label] = bayPanels[title] || [
    currentStep.icon,
    info.phase === 0 ? 'Select work item' : tasks[state.module][state.station],
  ]
  panel.style.setProperty('--accent', info.accent)
  panel.dataset.model = info.model
  panel.dataset.phase = String(info.phase)
  $('bayPath').innerHTML =
    '<span>Audisium</span>' +
    I('chevron-right', 16) +
    (info.menu && !info.result ? 'Operator menu' : m().name)
  $('bayLevel').innerHTML =
    I('star', 19) +
    'Level ' +
    (4 + Math.floor(state.xp / 1000)) +
    '<small>' +
    (state.xp % 1000) +
    ' / 1,000 XP</small>'
  $('panelTitle').textContent = title
  $('bayLabel').innerHTML =
    I(icon, 18) +
    (info.menu ? eyebrow : 'Station ' + (state.station + 1) + ' of ' + steps().length + ' · Practice')
  const phases = ['Setup', 'Task', 'Finish']
    .map(
      (item, i) =>
        '<span class="' +
        (i < info.phase ? 'past' : i === info.phase ? 'now' : 'future') +
        '"><i>' +
        (i < info.phase ? I('check', 12) : i + 1) +
        '</i>' +
        item +
        '</span>',
    )
    .join('')
  $('missionHeader').innerHTML =
    '<div class="console-title"><span class="symbol mini" data-mini="' +
    icon +
    '"><canvas aria-hidden="true"></canvas>' +
    '</span><div><div class="hud-meta">' +
    (info.menu ? 'Practice mode' : eyebrow) +
    '</div><h3>' +
    label +
    '</h3></div><div class="fins" aria-hidden="true"></div></div>' +
    (!info.menu || info.result ? '<div class="pipeline">' + phases + '</div>' : '')
  const area = $('missionContent')
  area.innerHTML = '<div class="screen-step">' + content + '</div>'
  const previous = document.activeElement
  const opened = panel.open
  if (!opened) {
    document.body.classList.add('in-bay')
    panel.showModal()
  }
  panel.scrollTop = 0
  area.scrollTop = 0
  // The close button is the initial focus only when entering the station.
  if (!opened) $('leaveBay').focus({ preventScroll: true })
  else if (!panel.contains(previous)) {
    $('panelTitle').setAttribute('tabindex', '-1')
    $('panelTitle').focus({ preventScroll: true })
  }
  arcade.mount(state.module, state.station, !info.menu && info.phase === 0 ? steps() : null, (i) => {
    select(i)
    station()
  })
  const checklist = [...area.querySelectorAll('.checkline input')]
  const fraction = checklist.length ? checklist.filter((x) => x.checked).length / checklist.length : 0
  const ready =
    info.model === 'reward' ? 1 : info.model === 'pilot' ? (state.xp % 1000) / 1000 : fraction
  syncEquipment()
  bay.show(info, details.progress ?? ready, details.rot || 0)
  // Keep the controls flat enough to read while the casing responds to the pointer.
  const rim = panel.querySelector('.console-rim')
  rim.onpointermove = (e) => {
    if (reduced() || e.pointerType !== 'mouse') return
    const rect = rim.getBoundingClientRect()
    rim.style.setProperty(
      '--rx',
      ((0.5 - (e.clientY - rect.top) / rect.height) * 1.15).toFixed(3) + 'deg',
    )
    rim.style.setProperty(
      '--ry',
      (((e.clientX - rect.left) / rect.width - 0.5) * 1.65).toFixed(3) + 'deg',
    )
  }
  rim.onpointerleave = () => {
    rim.style.removeProperty('--rx')
    rim.style.removeProperty('--ry')
  }

  // Remove handlers belonging to the previous dialog, including their record references.
  const live = []
  panel.querySelectorAll('[data-action]').forEach((b) => {
    live.push(handlers[+b.dataset.action])
    b.dataset.action = String(live.length - 1)
  })
  handlers = live
}
function clean() {
  arcade.stop()
  bay.stop()
  document.body.classList.remove('in-bay')
  clearTimeout(timer)
  busy = false
  activePage = ''
  handlers = []
  nav()
  world.enable(!listMode)
}
function close() {
  panel.close()
  clean()
}
panel.addEventListener('cancel', (e) => {
  e.preventDefault()
  close()
  playCue('back')
})
panel.onclick = (e) => {
  const b = e.target.closest('[data-action]')
  if (b) {
    const f = handlers[+b.dataset.action]
    if (f) {
      playCue('tap')
      f()
    }
    return
  }
  const box = panel.getBoundingClientRect()
  if (
    e.target === panel &&
    (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
  )
    close()
}
function go(mod, i, open = false) {
  close()
  state.module = mod
  state.station = i
  renderMap()
  playCue('choose', state.station)
  if (open) station()
}
function workspaces() {
  show(
    'Choose workspace',
    stack(
      ...modules.map((module, i) =>
        row(
          module.icon,
          module.name,
          limit(state, i) + ' stations',
          () => go(i, i === state.module ? state.station : i < 2 ? 2 : 0),
          state.module === i,
        ),
      ),
    ) +
      '<div class="note">Training mode uses sample records. Nothing is sent to the production system.</div>',
    'Operator menu',
  )
}
function controls() {
  show(
    'Controls',
    '<p>Choose a station and press Start station. Drag a 3D model to inspect it. Tap the scanner to run a sample scan.</p><div class="surface">' +
      [
        ['Choose a station', '1', '–', String(steps().length)],
        ['Move between stations', '←', '→'],
        ['Start the selected station', 'Enter'],
        ['Toggle list view', 'L'],
        ['Sound on or off', 'M'],
        ['Close a panel', 'Esc'],
      ]
        .map(
          ([title, ...keys]) =>
            '<div class="keyline">' +
            title +
            '<span>' +
            keys.map((k) => (k === '–' ? k : '<kbd>' + k + '</kbd>')).join('') +
            '</span></div>',
        )
        .join('') +
      '</div><p>Choose a workspace from its name. Use the arrows on a work item to cycle through the queue, or press its center to see every option. Tap a QR tag, drag it to the reader or enter its code.</p>' +
      actions(btn('Settings', settings), btn('Got it', close, 'primary')),
    'Station map',
  )
}
function profile() {
  show(
    'Operator profile',
    '<div class="surface"><div class="row"><strong>Alex Morgan</strong>' +
      tag('Level ' + (4 + Math.floor(state.xp / 1000))) +
      '</div><div class="note">Demo operator · ' +
      (prefs().participant ? 'Participant' : 'Full training access') +
      '</div></div><p>Your progress and preferences are ' +
      (local ? 'saved in this browser.' : 'available only in this session.') +
      '</p>' +
      actions(btn('Settings', settings), btn('View progress', progress, 'primary')),
    'Simulation',
  )
}
function settings() {
  const flag = (id, text, note, on) =>
    '<label class="prefs switch"><span>' +
    text +
    '<small>' +
    note +
    '</small></span><input id="' +
    id +
    '" type="checkbox" ' +
    (on ? 'checked' : '') +
    '></label>'
  show(
    'Settings',
    flag('audio', 'Sound effects', 'Short cues for selection and completion.', prefs().sound) +
      '<label class="prefs">Volume <output id="volnum">' +
      prefs().volume +
      '%</output><input type="range" id="vol" min="0" max="100" value="' +
      prefs().volume +
      '"></label>' +
      flag('still', 'Reduce motion', 'Stop map animation and moving light effects.', reduced()) +
      flag(
        'participant',
        'Participant view',
        'Hide Quality Control in both digitization workspaces.',
        prefs().participant,
      ) +
      '<div class="surface">Training mode<div class="note">All records, scans and points are simulated. Each completed step earns 25 XP once per item. There is no time limit.</div></div>' +
      actions(btn('Reset simulation', confirmReset, 'warn'), btn('Done', close, 'primary')),
    'Preferences',
  )
  $('audio').onchange = () => {
    soundToggle()
    $('vol').value = prefs().volume
    $('volnum').textContent = prefs().volume + '%'
    bay.signal('focus', prefs().sound ? prefs().volume / 100 : 0)
  }
  $('vol').oninput = (e) => {
    prefs().volume = +e.target.value
    prefs().sound = !!prefs().volume
    $('volnum').textContent = prefs().volume + '%'
    $('audio').checked = prefs().sound
    volume(prefs())
    save()
    soundUI()
  }
  $('vol').onchange = () => {
    unlock()
    playCue('choose', 2)
  }
  $('still').onchange = (e) => {
    prefs().motion = e.target.checked
    save()
    soundUI()
    bay.refresh()
  }
  $('participant').onchange = (e) => {
    prefs().participant = e.target.checked
    renderMap()
    world.enable(false)
  }
}
function confirmReset() {
  show(
    'Reset simulation?',
    '<p>This clears sample work, points earned and saved station choices on this device. Your sound and motion settings will stay the same.</p>' +
      actions(
        btn('Cancel', settings),
        btn(
          'Reset simulation',
          () => {
            const p = prefs()
            state = seeded()
            state.prefs = p
            save()
            close()
            renderMap()
            toast('Simulation reset')
          },
          'warn',
        ),
      ),
    'Preferences',
  )
}
function schedule() {
  const slots = [
    ['9:00 AM', 'Preparation', 0, 1],
    ['10:30 AM', 'Scanning', 0, 2],
    ['12:00 PM', 'Lunch break'],
    ['1:00 PM', 'Verification', 0, 3],
    ['2:30 PM', 'Film scanning', 1, 2],
    ['3:30 PM', 'Test scripts', 2, 0],
  ]
  show(
    'My schedule',
    stack(
      ...slots.map(([time, name, mod, i]) =>
        mod === undefined
          ? '<div class="control">' + I('coffee') + '<span>' + time + '</span>Lunch break</div>'
          : row(modules[mod].steps[i].icon, name, time + ' · ' + modules[mod].name, () => go(mod, i)),
      ),
    ) + '<div class="note">Select a work block to find its station on the map.</div>',
    'Sample shift · 9 AM to 4 PM',
    'Schedule',
  )
}
function progress(tab = 0) {
  const logs = state.log.filter((l) => l.mod === state.module)
  const history = tab === 2 ? logs.filter((l) => l.issue) : logs
  const metric = (val, label) =>
    '<div class="metric"><strong>' + val + '</strong><small>' + label + '</small></div>'
  const stats =
    '<div class="metrics">' +
    metric(logs.filter((l) => l.ok).length, 'Steps done') +
    metric(
      logs.reduce((a, b) => a + b.xp, 0),
      'XP earned',
    ) +
    metric(logs.filter((l) => l.issue).length, 'Reports') +
    '</div>'
  const segment =
    '<div class="segment">' +
    ['Active queue', 'Activity', 'Error reports']
      .map((label, i) => btn(label, () => progress(i), tab === i ? 'active' : ''))
      .join('') +
    '</div>'
  let body =
    tab === 0
      ? stack(
          ...steps().map((s, i) =>
            row(s.icon, s.name, queue(state, state.module, i).length + ' waiting', () =>
              go(state.module, i, true),
            ),
          ),
        )
      : history.length
        ? history
            .map(
              (l) =>
                '<div class="control"><div>' +
                l.title +
                ' · ' +
                m().steps[l.from].name +
                '<br><span>' +
                (l.issue || 'Sent to ' + (m().steps[l.to]?.name || 'completed work')) +
                ' · ' +
                new Date(l.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) +
                '</span></div>' +
                tag(l.issue ? 'Reported' : '+' + l.xp + ' XP', l.issue ? 'alert' : 'good') +
                '</div>',
            )
            .join('')
        : '<p>' +
          (tab === 1
            ? 'Finish a station step to see its activity here.'
            : 'No errors reported in this workspace.') +
          '</p>'
  show(
    'My progress',
    stats +
      segment +
      body +
      (tab === 0 && state.module < 2
        ? actions(btn('Intake', intake), btn('Active folders', folderList))
        : '') +
      '<div class="note">Level ' +
      (4 + Math.floor(state.xp / 1000)) +
      ' · ' +
      (1000 - (state.xp % 1000)) +
      ' XP until the next level across all workspaces.</div>',
    m().name,
    'Progress',
  )
}
function folderList() {
  const rows = state.rows.filter((r) => r.mod === state.module && r.stage < steps().length)
  show(
    'Active folders',
    stack(
      ...rows.map((r) =>
        row(
          m().steps[r.stage].icon,
          r.title + ' · ' + r.box,
          r.order + ' · ' + m().steps[r.stage].name,
          () => {
            select(r.stage)
            station(r.id)
          },
        ),
      ),
    ) +
      (rows.length ? '' : '<p>No active items.</p>') +
      actions(btn('Progress', progress), btn('Intake', intake, 'primary')),
    m().name,
  )
}
function intake() {
  show(
    'Receive a box',
    field('customer', 'Customer', customers) +
      field('order', 'Order', ['ORD-480', 'ORD-481']) +
      field('delivery', 'Delivery service', ['In person', 'Courier', 'Internal transfer']) +
      '<p>Add one sample ' +
      (state.module ? 'reel' : 'folder') +
      ' to the first station.</p>' +
      actions(
        btn('Cancel', progress),
        btn(
          'Receive box',
          () => {
            const r = record(state.module, 0, state.serial++)
            r.customer = $('customer').value
            r.order = $('order').value
            r.delivery = $('delivery').value
            state.rows.unshift(r)
            save()
            renderMap()
            select(0)
            station(r.id)
          },
          'primary',
        ),
      ),
    'Intake · Simulation',
  )
}
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || panel.open || e.repeat) return
  const k = e.key.toLowerCase()
  if (/^[1-5]$/.test(k) && steps()[+k - 1]) {
    select(+k - 1)
    document.activeElement?.blur()
  } else if (k === 'arrowleft' || k === 'arrowright') {
    const n = steps().length
    select((state.station + (k === 'arrowleft' ? -1 : 1) + n) % n)
    document.activeElement?.blur()
  } else if (k === 'enter' && !e.target.closest?.('button,a')) launch()
  else if (k === 'l') toggleView(!listMode)
  else if (k === 'm') $('sound').click()
  else if (k === '?') controls()
  else return
  e.preventDefault()
})
renderMap()
if (walkthrough) station(120)

function station(id) {
  const i = state.station,
    mod = state.module,
    s = steps()[i],
    rows = queue(state, mod, i)
  let r = rows.find((r) => r.id === id) || rows[0]
  const head = m().name + ' · Simulation'
  if (!r) {
    const create = () => {
      let item = record(mod, i, state.serial++)
      state.rows.push(item)
      save()
      renderMap()
      station(item.id)
    }
    show(
      s.name,
      '<p>No work is waiting at this station. Add a sample item to practice another round.</p>' +
        actions(back(), btn('Add sample item', create, 'primary')),
      head,
    )
    return
  }
  const byCustomer = mod < 2 && i === 4
  const activeRows = byCustomer ? customerRows(rows, r) : rows
  let content =
    '<div class="row objective"><span class="muted">' +
    s.desc +
    '</span>' +
    tag(activeRows.length + ' waiting') +
    '</div>'
  const subset = mod < 2 ? i === 0 || i === 4 : false
  if (subset) {
    if (byCustomer)
      content += field('cust', 'Customer', [...new Set(rows.map((item) => item.customer))], r.customer)
    content += field('order', 'Order', [...new Set(activeRows.map((item) => item.order))], r.order)
  }
  const filtered = subset ? activeRows.filter((item) => item.order === r.order) : rows
  content += field(
    'item',
    mod < 2 ? 'Work item' : 'Assignment',
    filtered.map((item) => [
      item.id,
      item.title + (mod < 2 ? ' · Box ' + item.box : '') + (item.checks.length ? ' · Saved' : ''),
    ]),
    r.id,
  )
  if (r.issue) content += '<div class="surface">' + tag('Rework', 'alert') + ' ' + r.issue + '</div>'
  if (mod < 2) {
    if (i === 2) {
      const formats = mod === 0 ? ['Rapid scanner', 'Large format'] : ['Microfilm', 'Microfiche']
      content += field(
        'format',
        mod === 0 ? 'Scanner format' : 'Film format',
        formats,
        r.format || formats[0],
      )
    }
    content +=
      readerMarkup(r.qr) +
      err +
      '<div class="reader-keys">' +
      btn('Simulate QR scan', () => arcade.scan(r.qr, read), 'scan-key', 'id="simulateQR"') +
      btn('Submit code', read, 'scan-key') +
      '</div>'
  } else
    content += actions(
      back(),
      btn(mod === 2 && i === 0 ? 'Claim script' : 'Open item', () => task(r), 'primary'),
    )
  show(s.name, content, head)
  $('item').onchange = (e) => {
    station(+e.target.value)
  }
  if (byCustomer)
    $('cust').onchange = (e) => station(rows.find((item) => item.customer === e.target.value).id)
  if (subset) $('order').onchange = (e) => station(activeRows.find((t) => t.order === e.target.value).id)
  function read() {
    if ($('qr').value.toUpperCase().trim() !== r.qr) {
      $('qr').setAttribute('aria-invalid', 'true')
      $('qr').dispatchEvent(new window.Event('validate'))
      failure('The code must match the selected item. Check the box and folder number.')
      return
    }
    if (i === 2) r.format = $('format').value
    playCue('qr')
    save()
    task(r)
    bay.signal('scan')
  }
  if (mod < 2)
    $('qr').onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        read()
      }
    }
}
function task(r) {
  const mId = r.mod,
    i = r.stage,
    s = modules[mId].steps[i],
    film = mId === 1
  const header = r.title + ' · ' + (mId < 2 ? r.box + ' · ' : '') + 'Simulation'
  const saveExit = () =>
    btn('Save & exit', () => {
      save()
      close()
      toast('Work saved on this device')
    })
  function checks(items, submit, extra = '', subtitle = '') {
    let controls = stack(
      ...items.map(
        (name, j) =>
          '<label class="checkline"><input type="checkbox" value="' +
          j +
          '" ' +
          (r.checks.includes(j) ? 'checked' : '') +
          '>' +
          name +
          '</label>',
      ),
    )
    show(
      s.name,
      (subtitle ? '<p>' + subtitle + '</p>' : '') +
        extra +
        controls +
        err +
        actions(
          saveExit(),
          btn(
            submit,
            () => {
              if (items.some((_, j) => !r.checks.includes(j))) {
                failure('Check each item before completing this step.')
                return
              }
              finish(r)
            },
            'primary',
          ),
        ),
      header,
    )
    panel.querySelectorAll('input[type=checkbox]').forEach(
      (el) =>
        (el.onchange = () => {
          const value = +el.value
          r.checks = el.checked
            ? [...new Set([...r.checks, value])]
            : r.checks.filter((k) => k !== value)
          save()
          $('err').textContent = ''
          bay.signal('check', r.checks.length / items.length, value)
          playCue('choose', value)
        }),
    )
  }
  if (mId < 2) {
    if (i === 0) {
      let cover =
        '<div class="surface"><div class="row"><b>' +
        r.order +
        '</b>' +
        I('qr-code', 30) +
        '</div>' +
        r.qr +
        '</div>'
      if (!r.cover) {
        show(
          s.name,
          '<p>Generate a cover page for the selected ' +
            (film ? 'reel' : 'folder') +
            '.</p>' +
            cover +
            actions(
              btn('Change box', () => station(r.id)),
              btn(
                I('printer', 18) + 'Generate cover',
                () => {
                  r.cover = true
                  save()
                  playCue('qr')
                  task(r)
                },
                'primary',
              ),
            ),
          header,
        )
      } else
        checks(
          [
            'The printed code matches the box',
            'Cover placed before the ' + (film ? 'reel' : 'first page'),
          ],
          'Covers placed',
          cover,
        )
    } else if (i === 1) {
      checks(
        film
          ? ['Reel ID matches the cover', 'Film checked for damage', 'Leader ready for loading']
          : ['Staples and clips removed', 'Pages unfolded and in order', 'Cover sheet placed on top'],
        'Fully prepped',
        '<div class="surface">' + tag(r.order) + ' &nbsp; ' + r.qr + '</div>',
      )
    } else if (i === 2) scan(r)
    else review(r, [1, 2, 3].find((n) => !r.checks.includes(n)) || 3)
    return
  }
  if (mId === 2) {
    const test = 'Select Scanning on the station map. Confirm that the action panel reads “Scanning”.'
    const result = r.passed === false ? 'Failed' : 'Passed'
    if (i === 0) {
      show(
        s.name,
        '<p>Run the sample navigation test.</p><div class="surface">' +
          tag('Claimed by you') +
          '<h3>Station selection</h3>' +
          test +
          '</div><p>Observed label</p><div class="surface"><b>' +
          (r.id % 2 ? 'Preparation' : 'Scanning') +
          '</b></div>' +
          err +
          actions(
            ...[false, true].map((v) =>
              btn(
                v ? 'Pass' : 'Fail',
                () => {
                  if (v !== !(r.id % 2))
                    return failure('Compare the observed label with the expected label again.')
                  r.passed = v
                  finish(r, null, v ? '' : 'Station label mismatch')
                },
                v ? 'primary' : 'warn',
              ),
            ),
          ),
        header,
      )
    } else if (i === 1)
      checks(
        ['Expected and observed labels compared', 'Outcome recorded correctly'],
        'Confirm result',
        '<div class="surface">Station selection · ' +
          result +
          '<br>Expected Scanning<br>Observed ' +
          (r.passed === false ? 'Preparation' : 'Scanning') +
          '</div>',
      )
    else
      checks(
        ['Result included in the run summary'],
        'Close run',
        '<div class="surface">Station selection · ' +
          result +
          '<br>1 test executed · ' +
          (r.passed === false ? '1 defect' : '0 defects') +
          '</div>',
      )
    return
  }
  if (mId === 3) {
    const marks = [(r.id + 7) % 10, 8, (r.id % 7) + 2]
    if (i === 0)
      checks(
        ['File name and exam version match', 'Three marks columns present'],
        'Import sample',
        '<div class="surface">Exam-' +
          r.id +
          '.csv<br>Version A · Sample row<br>' +
          [r.id, ...marks].join(', ') +
          '</div>',
      )
    else {
      let labels = ['Test number', 'Mark 1', 'Mark 2', 'Mark 3']
      show(
        s.name,
        '<div class="surface">Test number <b>' +
          r.id +
          '</b><br>Marks &nbsp; <b>' +
          marks.join(' &nbsp; · &nbsp; ') +
          '</b></div><p>Enter the values exactly as shown.</p>' +
          labels
            .map(
              (l, j) =>
                '<label class="field">' + l + '<input type="number" min="0" id="mark' + j + '"></label>',
            )
            .join('') +
          err +
          actions(
            back(),
            btn(
              'Complete test',
              () => {
                const mismatch = [r.id, ...marks].findIndex((v, j) => $('mark' + j).value !== String(v))
                if (mismatch !== -1) {
                  failure('Check the value for ' + labels[mismatch].toLowerCase() + '.')
                  $('mark' + mismatch).focus()
                  return
                }
                finish(r)
              },
              'primary',
            ),
          ),
        header,
      )
    }
    return
  }
  if (mId === 4) {
    const site = r.id % 2 ? 'North office' : 'West office'
    const data =
      '<div class="surface">Sample metadata · ' +
      site +
      '<br>Evidence ID EV-' +
      r.id +
      '<br>Case C-' +
      r.id +
      '</div>'
    if (i === 0 || i === 1) {
      show(
        s.name,
        data +
          field(
            'match',
            i === 0 ? 'Location' : 'Case number',
            i === 0
              ? ['Choose location', 'North office', 'West office']
              : ['Choose case', 'C-' + (r.id + 1), 'C-' + r.id],
          ) +
          err +
          actions(
            back(),
            btn(
              i === 0 ? 'Import sample' : 'Link case',
              () => {
                if ($('match').value !== (i === 0 ? site : 'C-' + r.id))
                  return failure('The selection must match the sample metadata.')
                finish(r)
              },
              'primary',
            ),
          ),
        header,
      )
    } else
      checks(
        ['One case linked to one evidence ID'],
        'Finish review',
        data + '<div class="surface">1 record imported · 1 linked · 0 unmatched</div>',
      )
  }
}
function samplePage(r, p = 1) {
  const film = r.mod === 1
  return (
    '<div class="scanpage" style="--page-angle:' +
    (r.rot || 0) +
    'deg"><b>' +
    r.customer +
    '</b><div>' +
    r.title +
    ' · ' +
    (film ? 'Frame ' : 'Page ') +
    p +
    ' of 3</div><div>' +
    ['Project register', 'Inventory sheet', 'Archive receipt'][p - 1] +
    '<br>Ref. ' +
    r.order +
    ' / ' +
    r.box +
    '</div></div>'
  )
}
function scan(r) {
  const film = r.mod === 1,
    qty = film ? 'frames' : 'pages'
  const status = r.scanned
    ? film
      ? '3 frames captured'
      : '3 pages processed · OCR complete'
    : 'Ready to capture 3 ' + qty
  const btnLabel = r.scanned ? 'Send to ' + (film ? 'processing' : 'verification') : 'Start scan'
  show(
    'Scanning',
    '<div class="row">' +
      tag(r.format || 'Rapid scanner') +
      '<span class="muted">' +
      r.title +
      '</span></div><div class="scanner-tray" id="tray">' +
      samplePage(r) +
      '</div><p id="scanstatus" role="status">' +
      status +
      '</p><div class="track"><i id="scanbar" style="width:' +
      (r.scanned ? 100 : 0) +
      '%"></i></div>' +
      actions(
        btn('Report error', () => report(r, 1), 'secondary', 'id="report"'),
        btn(
          btnLabel,
          () => {
            if (busy) return
            if (r.scanned) {
              r.scanned = false
              finish(r)
              return
            }
            playCue('scan')
            busy = true
            syncEquipment()
            $('runScan').disabled = true
            $('report').disabled = true
            $('tray').classList.add('scanning')
            let j = 0
            function next() {
              if (!panel.open || !busy) return
              if (++j <= 3) {
                $('tray').innerHTML = samplePage(r, j)
                $('scanstatus').textContent = 'Captured ' + j + ' of 3 ' + qty
                $('scanbar').style.width = j * 25 + '%'
                bay.signal('scan', j / 4)
                playCue('page')
              } else if (j === 4)
                $('scanstatus').textContent = film ? 'Preparing frames…' : 'Running sample OCR…'
              else {
                busy = false
                r.scanned = true
                save()
                playCue('qr')
                scan(r)
                return
              }
              timer = setTimeout(next, reduced() ? 140 : 575)
            }
            next()
          },
          'primary',
          'id="runScan"',
        ),
      ),
    'Simulation · ' + r.box,
  )
  if (r.scanned) bay.signal('done', 1)
}
function review(r, page = 1) {
  const qc = r.stage === 4,
    film = r.mod === 1
  const title = modules[r.mod].steps[r.stage].name
  const viewed = new Set(r.checks)
  const body =
    '<div class="row">' +
    tag(r.order) +
    '<span class="muted">' +
    viewed.size +
    ' of 3 checked</span></div><div class="scanner-tray">' +
    samplePage(r, page) +
    '</div>' +
    '<div class="row">' +
    btn('Previous', () => review(r, page - 1), 'link', page === 1 ? 'disabled' : '') +
    btn(
      I('rotate-ccw', 16) + 'Rotate',
      () => {
        r.rot = (r.rot + 180) % 360
        r.checks = []
        save()
        review(r, page)
      },
      'link',
    ) +
    btn('Next', () => review(r, page + 1), 'link', page === 3 ? 'disabled' : '') +
    '</div><div class="page-rack" aria-label="Review progress">' +
    [1, 2, 3]
      .map((n) =>
        btn(
          '<i aria-hidden="true">' +
            (viewed.has(n) ? I('check', 15) : n) +
            '</i>' +
            (film ? 'Frame ' : 'Page ') +
            n,
          () => review(r, n),
          'chip' + (viewed.has(n) ? ' checked' : ''),
          (n === page ? 'aria-current="step" ' : '') +
            'aria-label="' +
            (film ? 'Frame ' : 'Page ') +
            n +
            (viewed.has(n) ? ', checked' : '') +
            '"',
        ),
      )
      .join('') +
    '</div><p>Check that the text is upright, readable and in the right order.</p>' +
    err +
    actions(
      btn(qc ? 'Rework' : 'Report error', () => report(r, 2), 'secondary'),
      btn(
        viewed.size === 3 ? (qc ? 'Approve' : 'Finish review') : 'Confirm ' + (film ? 'frame' : 'page'),
        () => {
          if (r.rot !== 0) return failure('Rotate the sample so the text is upright.')
          if (viewed.size === 3) {
            finish(r)
            return
          }
          viewed.add(page)
          r.checks = [...viewed]
          save()
          playCue('qr')
          review(r, [1, 2, 3].find((k) => !viewed.has(k)) || page)
        },
        'primary',
      ),
    )
  show(title, body, 'Simulation · ' + r.title + ' · ' + r.box, '', {
    progress: viewed.size / 3,
    rot: r.rot,
  })
  playCue('page')
}
function report(r, target) {
  const destinations =
    target === 1
      ? [[1, 'Preparation']]
      : [[2, 'Scanning'], ...(r.stage === 4 ? [[3, r.mod === 1 ? 'Processing' : 'Verification']] : [])]
  show(
    'Report an issue',
    field('issue', 'Reason', [
      'Missing page or frame',
      'Image out of focus',
      'Incorrect sequence',
      'Damaged original',
      'Incorrect cover',
    ]) +
      field('dest', 'Return to', destinations) +
      '<p>The sample will move back to the selected station for rework.</p>' +
      actions(
        btn('Cancel', () => task(r)),
        btn(
          'Send for rework',
          () => {
            r.scanned = false
            r.rot = 0
            finish(r, +$('dest').value, $('issue').value)
          },
          'warn',
        ),
      ),
    'Simulation · ' + r.title,
  )
}
function finish(r, to = null, issue = '') {
  const prev = Math.floor(state.xp / 1000),
    l = advance(state, r, to, issue),
    next = steps()[r.stage],
    all = m().steps[r.stage],
    levelUp = Math.floor(state.xp / 1000) > prev
  save()
  renderMap()
  playCue(l.ok ? (levelUp ? 'level' : 'complete') : 'flag')
  const info = all ? r.title + ' is now in ' + all.name + '.' : r.title + ' has finished all stations.'
  const remaining = queue(state, r.mod, l.from).length
  const options = [back()]
  if (remaining) options.push(btn('Next item', () => station(), next ? 'secondary' : 'primary'))
  if (next)
    options.push(
      btn(
        'Open ' + next.name,
        () => {
          select(r.stage)
          station(r.id)
        },
        'primary',
      ),
    )
  show(
    levelUp ? 'Level up!' : l.ok ? 'Step complete' : 'Rework requested',
    '<div class="success"><span class="symbol" style="--accent:' +
      (l.ok ? '#64f4c8' : '#ffb267') +
      '">' +
      I(l.ok ? 'circle-check' : 'flag', 35) +
      '</span><h3>' +
      m().steps[l.from].name +
      '</h3><p>' +
      info +
      '</p>' +
      (l.xp ? tag('+' + l.xp + ' XP', 'good') : tag(l.ok ? 'Recorded' : 'Report saved')) +
      '</div>' +
      actions(...options),
    'Simulation · ' + r.title,
  )
  if (l.xp && !reduced()) {
    const badge = panel.querySelector('.success .symbol')
    for (let n = 0; n < 14; n++) {
      const spark = document.createElement('i')
      const angle = (Math.PI * n) / 7
      spark.className = 'spark'
      spark.style.setProperty('--x', Math.cos(angle) * (76 + (n % 3) * 21) + 'px')
      spark.style.setProperty('--y', Math.sin(angle) * (61 + (n % 3) * 15) + 'px')
      spark.style.background = accents[n % 5]
      badge.appendChild(spark)
    }
  }
}
