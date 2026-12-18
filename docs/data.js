const station = (name, icon, desc, model, route) => ({
  name,
  icon,
  desc,
  model,
  route: '/modules/' + route,
})
export const modules = [
  {
    code: 'TNDS',
    name: 'Document Digitization',
    icon: 'files',
    steps: [
      station('Cover', 'file-text', 'Match a box to its order and place cover pages.', 0, 'TNDS-cover'),
      station(
        'Preparation',
        'folder-open',
        'Prepare each folder for the scanner.',
        1,
        'TNDS-preparation',
      ),
      station(
        'Scanning',
        'scan-line',
        'Scan prepared folders and send them for verification.',
        2,
        'TNDS-scanning',
      ),
      station(
        'Verification',
        'search-check',
        'Check page order, clarity and orientation.',
        3,
        'TNDS-verification',
      ),
      station(
        'Quality Control',
        'shield-check',
        'Approve verified work or send it back for rework.',
        4,
        'TNDS-QC',
      ),
    ],
  },
  {
    code: 'FD',
    name: 'Film Digitization',
    icon: 'film',
    steps: [
      station(
        'Receiving',
        'package',
        'Match the reel to an order and generate its cover.',
        0,
        'FD-receiving',
      ),
      station(
        'Preparation',
        'clapperboard',
        'Inspect the reel and prepare it for scanning.',
        1,
        'FD-preparation',
      ),
      station('Scanning', 'scan-line', 'Capture the prepared frames for processing.', 2, 'FD-scanning'),
      station('Processing', 'film', 'Review framing and adjust image orientation.', 3, 'FD-processing'),
      station(
        'Quality Control',
        'shield-check',
        'Approve the reel or return it for rework.',
        4,
        'FD-QC',
      ),
    ],
  },
  {
    code: 'DataEntry',
    name: 'Data Entry',
    icon: 'keyboard',
    steps: [
      station(
        'Upload',
        'upload',
        'Check the sample exam file before importing it.',
        1,
        'DataEntry-upload',
      ),
      station('Enter marks', 'keyboard', 'Read the exam and enter the marks shown.', 0, 'DataEntry'),
    ],
  },
  {
    code: 'Bodycam',
    name: 'Body Cam',
    icon: 'video',
    steps: [
      station('Import', 'upload', 'Confirm the location and import sample metadata.', 0, 'Bodycam'),
      station('Cases', 'folder-open', 'Match a sample evidence ID to a case.', 1, 'Bodycam-management'),
      station(
        'Statistics',
        'chart-column',
        'Check the case totals and close the review.',
        3,
        'Bodycam-stats',
      ),
    ],
  },
]
export const customers = ['EPS training', 'Finch & Quill Law']
export function customerRows(rows, selected) {
  return rows.filter((item) => item.customer === selected.customer)
}
// Import once from the previous five-workspace layout. Keep the original
// storage entry available to older builds. Re-map both jobs and earned steps
// so revisiting a completed station still cannot award points twice.
export function importLegacyWorkspaces(saved) {
  const remap = (items) => items
    .filter((item) => item.mod !== 2)
    .map((item) => ({ ...item, mod: item.mod > 2 ? item.mod - 1 : item.mod }))
  const active = saved.module
  return {
    ...saved,
    rows: remap(saved.rows),
    log: remap(saved.log),
    module: active === 2 ? 0 : active > 2 ? active - 1 : active,
    station: active === 2 ? 3 : saved.station,
  }
}
export function seeded() {
  let rows = []
  modules.forEach((m, index) => {
    m.steps.forEach((s, i) => {
      for (let k = 0; k < (index < 2 ? 3 : 2); k++) rows.push(record(index, i, 100 + 10 * i + k))
    })
  })
  for (const mod of [0, 1]) {
    for (const id of [143, 144]) {
      rows.push({ ...record(mod, 4, id), customer: customers[1], order: 'ORD-' + (340 + id) })
    }
  }
  return {
    rows,
    log: [],
    prefs: { volume: 40, sound: true, motion: null, participant: false },
    serial: 200,
    xp: 620,
    module: 0,
    station: 2,
  }
}
export function record(mod, stage, id) {
  const tag = ['Folder', 'Reel', 'Exam', 'Case'][mod]
  return {
    mod,
    id,
    stage,
    customer: customers[0],
    title: tag + ' ' + id,
    box: 'B' + id,
    order: 'ORD-' + (480 + (id % 2)),
    qr: 'DEMO_B' + id + '_F01_' + (mod === 1 ? 'FILM' : 'DOC'),
    checks: [],
    format: '',
    rot: 0,
    issue: '',
  }
}
export const limit = (state, mod) =>
  modules[mod].steps.length - Number(state.prefs.participant && mod < 2)
export const queue = (s, m, i) => s.rows.filter((r) => r.mod === m && r.stage === i)
export function advance(s, r, back = null, issue = '') {
  const from = r.stage,
    steps = modules[r.mod].steps
  if (from >= steps.length || from >= limit(s, r.mod)) throw Error('This station is unavailable.')
  if (back !== null && (!Number.isInteger(back) || back < 0 || back >= from))
    throw Error('Invalid rework destination.')
  const done = back === null
  r.stage = done ? from + 1 : back
  r.checks = []
  r.issue = issue
  const prev = s.log.some((l) => l.id === r.id && l.mod === r.mod && l.from === from && l.ok)
  const xp = done && !prev ? 25 : 0
  s.xp += xp
  const log = {
    id: r.id,
    mod: r.mod,
    title: r.title,
    from,
    to: r.stage,
    ok: done,
    xp,
    issue,
    at: Date.now(),
    format: r.format,
  }
  s.log.unshift(log)
  return log
}
