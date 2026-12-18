import { paintChoice, paintTag, paintReader, paintKey, paintStation, paintSymbol } from './cartridges.js'

const canvas = '<canvas aria-hidden="true"></canvas>'
const sr = (s) => '<span class="sr-text">' + s + '</span>'
const fields = {
  customer: 'archive',
  cust: 'archive',
  order: 'cargo',
  delivery: 'drive',
  format: 'scanner',
  issue: 'alarm',
  dest: 'verify',
  match: 'camera',
}
const assignments = ['folder', 'reel', 'terminal', 'keypad', 'camera']
export function readerMarkup(qr) {
  return (
    '<button type="button" class="qr-tag" data-code="' +
    qr +
    '">' +
    canvas +
    sr('Scan sample QR code ' + qr) +
    '</button>' +
    '<label class="reader">' +
    canvas +
    sr('Scan or enter the code') +
    '<input id="qr" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Enter sample code" aria-describedby="err"></label>'
  )
}
function valuesFor(sel, mod) {
  return [...sel.querySelectorAll('option')].map((o, index, options) => {
    const name = o.textContent
    return {
      kind: sel.id === 'item' ? assignments[mod] : fields[sel.id],
      label: sel.getAttribute('aria-label'),
      value: name.replace(/ · Saved$/, ''),
      saved: name.endsWith(' · Saved'),
      count: options.length,
      index,
    }
  })
}
export function nextIndex(index, length, step) {
  return (index + length + step) % length
}
export function containsPoint(rect, x, y) {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
}
// Every control has a real DOM focus target, independent of its canvas skin.
export function deck({ panel, reduced, sound, pulse }) {
  const el = (id) => document.getElementById(id)
  const locker = el('locker'),
    rail = el('stationRail')
  const redraw = new WeakMap()
  const resize = new ResizeObserver((entries) => entries.forEach(({ target }) => redraw.get(target)?.()))
  function surface(host, painter, data, observer = resize) {
    const c = host.querySelector('canvas')
    const draw = () => {
      const w = host.clientWidth,
        h = host.clientHeight
      if (!w || !h) return
      if (painter === paintChoice && !data.option) {
        host.style.setProperty(
          '--arrow',
          Math.min(h * 0.546, w < 365 ? 31 : 39) + (w < 365 ? 5 : 10) + 'px',
        )
      }
      const ratio = Math.min(3, Math.max(2, window.devicePixelRatio || 1))
      c.width = Math.round(w * ratio)
      c.height = Math.round(h * ratio)
      const ctx = c.getContext('2d')
      ctx.scale(c.width / w, c.height / h)
      painter(ctx, w, h, data)
    }
    redraw.set(host, draw)
    observer.observe(host)
    draw()
    return draw
  }
  const previews = new ResizeObserver((entries) =>
    entries.forEach(({ target }) => redraw.get(target)?.()),
  )
  function hide() {
    if (locker.open) locker.close()
    previews.disconnect()
    locker.innerHTML = ''
    locker.onkeydown = null
  }
  locker.addEventListener('cancel', (e) => {
    e.preventDefault()
    e.stopPropagation()
    hide()
  })
  locker.onclick = (e) => {
    if (e.target === locker) hide()
  }
  function pick(opts, idx, select) {
    locker.innerHTML =
      '<section><div class="locker-heading"><h3 id="chooseTitle">Choose ' +
      opts[idx].label.toLowerCase() +
      '</h3>' +
      '<button class="tool" id="cancelChoice" aria-label="Cancel selection">×</button></div>' +
      '<div class="locker-list">' +
      opts
        .map(
          (o, i) =>
            '<button class="loot" type="button" aria-pressed="' +
            (idx === i) +
            '">' +
            canvas +
            sr(o.value + (o.saved ? ' · Saved' : '')) +
            '</button>',
        )
        .join('') +
      '</div></section>'
    el('cancelChoice').onclick = hide
    const items = [...locker.querySelectorAll('.loot')]
    locker.showModal()
    items.forEach((b, i) => {
      surface(b, paintChoice, { ...opts[i], option: true, selected: idx === i }, previews)
      b.style.setProperty('--delay', Math.min(i * 32, 180) + 'ms')
      b.onclick = () => {
        hide()
        select(i)
      }
    })
    items[idx].focus()
    locker.onkeydown = (e) => {
      let i = items.indexOf(document.activeElement)
      const offset = { ArrowDown: 1, ArrowRight: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
      if (offset && i !== -1) {
        e.preventDefault()
        items[nextIndex(i, items.length, offset)].focus()
        sound('move')
      }
    }
    sound('open')
  }
  function tilt(host, data, paint) {
    let frame
    function turn(to) {
      cancelAnimationFrame(frame)
      if (reduced()) {
        if (data.pose !== 0) {
          data.pose = 0
          paint()
        }
        return
      }
      const start = performance.now(),
        from = data.pose
      function step(now) {
        if (!host.isConnected || !panel.open) return
        const t = Math.min(1, (now - start) / 215)
        const pose = reduced() ? 0 : Math.round((from + (to - from) * (1 - (1 - t) ** 2)) * 4) / 4
        if (data.pose !== pose) {
          data.pose = pose
          paint()
        }
        if (t < 1 && !reduced()) frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    }
    host.onpointerenter = () => turn(1)
    host.onpointerleave = () => turn(0)
  }
  function setupField(sel, mod) {
    const host = sel.parentElement,
      opts = valuesFor(sel, mod)
    const canSwitch = opts.length > 1
    let idx = Math.max(
      0,
      [...sel.querySelectorAll('option')].findIndex((o) => o.selected),
    )
    const data = { ...opts[idx], pose: 0 }
    const main = host.querySelector('.choose')
    const prev = host.querySelector('.prior'),
      next = host.querySelector('.after')
    const paint = surface(host, paintChoice, data)
    function display() {
      const name = data.label + ' ' + data.value + (data.saved ? ' saved' : '')
      main.textContent = name
      main.setAttribute('aria-label', name + (canSwitch ? ', choose from ' + opts.length : ''))
      if (canSwitch) main.title = 'Choose ' + data.label.toLowerCase() + ' or use arrow keys'
    }
    function change(i, focus = 'choose') {
      const options = [...sel.querySelectorAll('option')]
      if (idx !== i) {
        options[idx].selected = false
        options[i].selected = true
        idx = i
        Object.assign(data, opts[i])
        display()
        paint()
        sound('slot', idx % 5)
        sel.dispatchEvent(new window.Event('change', { bubbles: true }))
        pulse('focus')
      }
      // If order or item changed, station() has already rebuilt the form.
      const row = el(sel.id)?.parentElement
      const focusEl = row?.querySelector('.' + focus) || row
      focusEl?.focus({ preventScroll: true })
      focusEl?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
      if (!reduced())
        row?.animate?.(
          [
            { transform: 'translateZ(-22px) rotateX(-9deg)' },
            { transform: 'translateZ(5px) rotateX(2deg)' },
            { transform: 'none' },
          ],
          { duration: 260 },
        )
    }
    display()
    if (!canSwitch) return
    main.onclick = () => pick(opts, idx, change)
    prev.onclick = () => change(nextIndex(idx, opts.length, -1), 'prior')
    next.onclick = () => change(nextIndex(idx, opts.length, 1), 'after')
    host.onkeydown = (e) => {
      const key = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.key]
      if (key || e.key === 'Home' || e.key === 'End') {
        e.preventDefault()
        change(key ? nextIndex(idx, opts.length, key) : e.key === 'Home' ? 0 : opts.length - 1)
      }
    }
    tilt(host, data, paint)
  }
  let pending,
    release = () => {}
  function prepareReader(tag) {
    const code = tag.dataset.code,
      reader = panel.querySelector('.reader'),
      input = el('qr')
    const action = el('simulateQR')
    const tagState = { code },
      state = {}
    const drawTag = surface(tag, paintTag, tagState)
    const drawReader = surface(reader, paintReader, state)
    const refresh = () => {
      state.active = document.activeElement === input || reader.classList.contains('target')
      state.ready = input.value.trim().toUpperCase() === code
      state.error = input.getAttribute('aria-invalid') === 'true'
      drawReader()
    }
    input.oninput = () => {
      input.removeAttribute('aria-invalid')
      el('err').textContent = ''
      refresh()
    }
    input.onfocus = input.onblur = refresh
    input.addEventListener('validate', refresh)
    panel.querySelectorAll('.scan-key').forEach((b) => {
      const label = b.textContent.trim()
      b.innerHTML = canvas + sr(label)
      surface(b, paintKey, { primary: action === b, label })
    })
    let grip,
      ignoreClick = false
    const over = (e) => containsPoint(reader.getBoundingClientRect(), e.clientX, e.clientY)
    function reset() {
      grip = null
      tagState.drag = false
      tag.style.removeProperty('transform')
      tag.classList.remove('moving')
      reader.classList.remove('target')
      refresh()
      drawTag()
    }
    tag.onpointerdown = (e) => {
      if (e.button !== 0 || pending || grip) return
      ignoreClick = false
      grip = { x: e.clientX, y: e.clientY, id: e.pointerId }
      tag.setPointerCapture?.(e.pointerId)
    }
    tag.onpointermove = (e) => {
      if (!grip || e.pointerId !== grip.id) return
      const x = e.clientX - grip.x,
        y = e.clientY - grip.y
      if (!tagState.drag && Math.hypot(x, y) < 6) return
      if (!tagState.drag) {
        tagState.drag = true
        drawTag()
        sound('lift')
        tag.classList.add('moving')
      }
      if (!reduced())
        tag.style.transform = 'translate3d(' + x + 'px,' + y + 'px,50px) rotateZ(-3deg) scale(.88)'
      reader.classList.toggle('target', over(e))
      refresh()
    }
    tag.onpointerup = (e) => {
      if (!grip || e.pointerId !== grip.id) return
      ignoreClick = !!tagState.drag
      const drop = ignoreClick && over(e)
      reset()
      if (drop) action.click()
      else if (ignoreClick) sound('back')
    }
    tag.onlostpointercapture = tag.onpointercancel = () => {
      if (grip) reset()
    }
    tag.onclick = (e) => {
      if (e.detail && ignoreClick) {
        ignoreClick = false
        return
      }
      action.click()
    }
    release = () => {
      clearTimeout(pending)
      pending = null
      release = () => {}
    }
  }
  function scan(code, read) {
    if (pending) return
    const input = el('qr')
    input.value = code
    input.oninput()
    if (reduced()) {
      read()
      return
    }
    input.readOnly = true
    const surface = panel.querySelector('.qr-tag')
    surface.classList.add('sweeping')
    sound('charge')
    pulse('scan')
    pending = setTimeout(() => {
      pending = null
      if (input === el('qr') && panel.open) {
        input.readOnly = false
        read()
      }
    }, 440)
  }
  function stop() {
    release()
    hide()
    resize.disconnect()
  }
  function mount(mod, index, steps, onSwitch) {
    stop()
    rail.hidden = !steps
    rail.innerHTML = ''
    if (steps) {
      rail.innerHTML = steps
        .map(
          (s, i) =>
            '<button type="button" title="' +
            s.name +
            '" aria-pressed="' +
            (index === i) +
            '">' +
            canvas +
            sr(s.name) +
            '</button>',
        )
        .join('')
      rail.querySelectorAll('button').forEach((b, i) => {
        surface(b, paintStation, { index: i, mod, selected: i === index })
        b.onclick = () => {
          if (i !== index) {
            onSwitch(i)
            rail.querySelectorAll('button')[i]?.focus({ preventScroll: true })
          }
        }
      })
    }
    panel.querySelectorAll('[data-mini]').forEach((symbol) => {
      const info = { name: symbol.dataset.mini, pose: 0 }
      const paint = surface(symbol, paintSymbol, info)
      if (symbol.closest('button')) tilt(symbol.closest('button'), info, paint)
    })
    panel.querySelectorAll('.cartridge select').forEach((s) => setupField(s, mod))
    const tag = panel.querySelector('.qr-tag')
    if (tag) prepareReader(tag)
  }
  return { mount, stop, scan }
}
