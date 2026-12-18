// One context for the entire session. The browser may suspend it until input.
let audio, master
export function audioReady() {
  return audio?.state === 'running'
}
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  if (!audio || audio.state === 'closed') {
    try {
      audio = new AC()
      master = audio.createGain()
      master.connect(audio.destination)
    } catch {
      // Audio may be unavailable in an embedded or restricted browser.
      audio = master = undefined
      return
    }
  }
  if (audio.state === 'suspended' || audio.state === 'interrupted') audio.resume().catch(() => {})
}
export function startAudio(root, preferences) {
  const enabled = () => preferences().sound && preferences().volume > 0
  // Retry in the original event, including touch and keyboard activation.
  // A normal control always keeps its own action. No audio-only gesture.
  function wake() {
    if (!enabled() || audioReady()) return
    if (audio) audio.onstatechange = null
    unlock()
  }
  for (const event of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'])
    root.addEventListener(event, wake, { capture: true, passive: true })

  if (!enabled()) return
  unlock()
  if (!audio) return
  // Some devices transition to running asynchronously even with autoplay.
  function welcome() {
    if (!audioReady()) return
    audio.onstatechange = null
    if (enabled() && !root.hidden) play(preferences(), 'entry')
  }
  audio.onstatechange = welcome
  welcome()
}
export function volume(p) {
  if (master) master.gain.setTargetAtTime(p.sound ? p.volume / 100 : 0, audio.currentTime, 0.012)
}
export function play(p, type = 'tap', index = 0) {
  // Never let hovering while suspended queue a burst of tones on activation.
  if (!p.sound || !audioReady() || p.volume <= 0) return
  volume(p)
  if (type === 'hover') {
    const t = audio.currentTime
    const osc = audio.createOscillator()
    const gate = audio.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(740, t)
    osc.frequency.linearRampToValueAtTime(1110, t + 0.055)
    gate.gain.setValueAtTime(0, t)
    gate.gain.linearRampToValueAtTime(0.085, t + 0.005)
    gate.gain.exponentialRampToValueAtTime(0.0001, t + 0.076)
    osc.connect(gate)
    gate.connect(master)
    osc.start(t)
    osc.stop(t + 0.08)
    return
  }
  const tones = {
    entry: [196, 392, 494],
    tap: [540],
    slot: [[293, 370, 440, 554, 659][index], 880],
    lift: [462, 693],
    charge: [220, 330, 494, 740, 988],
    page: [698, 932],
    move: [414, 550],
    choose: [[329, 392, 440, 523, 587][index], 659],
    open: [392, 523, 784],
    qr: [1047, 1397],
    complete: [523, 659, 784, 1047],
    level: [523, 659, 784, 1047, 1319, 1568],
    back: [490, 392],
    flag: [390, 330],
    scan: [330, 494, 659, 830],
  }[type]
  tones.forEach((f, i) => {
    const o = audio.createOscillator(),
      g = audio.createGain()
    let t = audio.currentTime + i * (type === 'scan' ? 0.134 : type === 'qr' ? 0.058 : 0.071)
    const duration = ['tap', 'page', 'move', 'slot', 'lift'].includes(type)
      ? 0.085
      : type === 'qr'
        ? 0.105
        : 0.257
    o.type = ['scan', 'slot', 'charge', 'lift'].includes(type) ? 'triangle' : 'sine'
    o.frequency.value = f
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(
      ['page', 'move', 'slot', 'charge', 'lift'].includes(type) ? 0.052 : 0.135,
      t + 0.009,
    )
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    o.connect(g)
    g.connect(master)
    o.start(t)
    o.stop(t + duration + 0.018)
  })
}

// Delegate to the nearest control so replacing a form never needs new sound listeners.
// A label and its input are one target, as are an icon and its parent button.
export function listenForHover(root, preferences, clock = () => performance.now()) {
  let last = null,
    nextAllowed = 0
  function over(event) {
    if (event.pointerType !== 'mouse' || event.buttons) return
    const element = event.target.closest?.('button,a[href],label,input,select,#holo')
    const target = element?.closest('label') || element || null
    if (target === last) return
    last = target
    if (
      !target ||
      target.matches(':disabled,[aria-disabled="true"]') ||
      target.querySelector('input:disabled,select:disabled')
    )
      return
    const p = preferences()
    if (!audioReady() || !p.sound || p.volume <= 0 || root.hidden) return
    const now = clock()
    if (now < nextAllowed) return
    nextAllowed = now + 85
    play(p, 'hover')
  }
  root.addEventListener('pointerover', over, true)
  root.addEventListener(
    'pointerout',
    (event) => {
      if (event.pointerType === 'mouse' && !event.relatedTarget) last = null
    },
    true,
  )
  root.addEventListener(
    'pointerdown',
    () => {
      nextAllowed = clock() + 110
    },
    true,
  )
}
