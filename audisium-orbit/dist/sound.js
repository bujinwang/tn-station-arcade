// Brief, low-level cues. No looping track or noise on page load.
let audio, master
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  if (!audio) {
    audio = new AC()
    master = audio.createGain()
    master.connect(audio.destination)
  }
  if (audio.state === 'suspended') audio.resume().catch(() => {})
}
export function volume(p) {
  if (master) master.gain.setTargetAtTime(p.sound ? p.volume / 100 : 0, audio.currentTime, 0.012)
}
export function play(p, type = 'tap', index = 0) {
  if (!p.sound || !audio || p.volume === 0) return
  volume(p)
  const tones = {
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
