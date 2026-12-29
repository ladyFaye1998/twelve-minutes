import { WebEvening, WebFooting, WebProp, learnToMove, learnToAct, learnToSpeak, chime, chimeRate } from './core/core-a9951d34.mjs'
import { Draw } from './draw-7e11be3d.js'
import { RoomLight } from './light-9a0af062.js'
import { Chat } from './chat-3e76fc91.js'
import { Sound } from './sound-ff953530.js'
import { load, once, has, open, text, fetchAll } from './files-f34a57b3.js'
import * as android from './android-ddfdb58d.js'
import * as iphone from './iphone-42c4325f.js'
import { inverse } from './iphone-42c4325f.js'
import * as journal from './log-fa5a4561.js'
const $ = id => document.getElementById(id), show = (id, text) => { const e = $(id); if (e.textContent !== (text || '')) e.textContent = text || ''; e.hidden = !text }
const gl = $('view').getContext('webgl2', { alpha: true, antialias: true, xrCompatible: true }), IDENTITY = Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)
const facts = window.facts = { mode: '', people: 0, knows: null, errors: [], frames: 0, news: null }        // for tests and for tracing trouble on a phone
addEventListener('error', e => facts.errors.push(String(e.message))); addEventListener('unhandledrejection', e => facts.errors.push(String(e.reason)))

const sound = new Sound(facts)
let chat = null, game, draw, eyes, eyesBusy = true, lastLook = 0, news = null; const daylight = new RoomLight()
const PEOPLE = ['ulyana', 'shurik', 'tsar', 'miloslavsky', 'yakin', 'zina', 'bunsha'], PROPS = ['chambers', 'breach', 'minute', 'stand', 'time_machine', 'sack', 'flask_amber', 'flask_blue', 'flask_green', 'flask_spark', 'fridge_shell', 'fridge_bubbles', 'fridge_fish', 'fridge_salad', 'fridge_pickles', 'fridge_rack', 'fridge_rack2'], props = new Map()
const packs = !!gl?.getExtension('WEBGL_compressed_texture_astc'), pictures = async n => packs && await has(n + '.tex') ? once(n + '.tex').catch(e => { facts.errors.push('pictures ' + e); return null }) : null
const moves = Promise.all([once('models/moves.bin').then(learnToMove), text('evening/lines.json').then(learnToSpeak)]).catch(e => facts.errors.push('moves ' + e))

async function film() {
  const v = $('film'); if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
  try {
    const b = await (await fetch('poster-d1fc4ec9.mp4')).blob(); if ($('start').hidden) return
    const url = v.src = URL.createObjectURL(b); v.muted = true; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); const go = () => { if (v.src && !document.hidden) v.play().catch(() => {}) }
    go(); addEventListener('pointerdown', go, { once: true }); document.addEventListener('visibilitychange', go)          // a phone that saves its battery waits for a touch
    film.end = () => { film.end = null; v.pause(); v.classList.remove('on'); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url) }
  } catch { /* the still picture stays */ }
}
async function prepare() {
  if (!await open) { $('why').textContent = 'Ссылка неполная: в ней не хватает кода после знака #. Откройте её целиком, как она была прислана.'; $('go').hidden = true; return }
  fetchAll(x => { $('ready').hidden = false; $('ready').textContent = x < 1 ? `Загружаю вечер на телефон: ${Math.round(x * 100)}%. Начинать можно уже сейчас` : 'Весь вечер уже в телефоне' }, ['eyes-2bc9ae19.js', 'net-ee950bf8.js', 'mic-843be58d.js', 'vision/net.bin', 'ort/ort-wasm-simd-threaded.wasm', 'vision/net.onnx', 'vision/floor-62e8cb45.onnx', 'vision/vocab-6c251fbd.bin', 'vision/labels-d1760e27.txt', 'ort/ort.wasm.min.mjs', 'ort/ort-wasm-simd-threaded.mjs'], n => packs || !n.endsWith('.tex'),
    n => /moves\.bin|lines\.json|cues|^core|^agents/.test(n) ? 0 : /^props\/(stand|time_machine|minute)|01-intro|05-disc/.test(n) ? 2.5 : 1 + 2 * PEOPLE.findIndex(w => n.includes(w)) || 9, x => facts.sight = x).catch(() => {})
  if (!gl) { $('why').textContent = 'Этот браузер не умеет показывать объёмную картинку. Откройте ссылку в свежем Chrome или Safari.'; return }
  const ar = await android.possible() ? android : await iphone.possible() ? iphone : null, apple = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  facts.can = ar === android ? 'android' : ar ? 'engine' : 'none'
  $('why').textContent = ar ? '' : apple ? 'Этот iPhone или этот браузер не умеет отслеживать комнату. Откройте ссылку в Safari и обновите iOS. Здесь можно посмотреть версию без камеры.'
    : /Android/.test(navigator.userAgent) ? 'Чтобы игра увидела вашу дверь, откройте ссылку в Chrome на телефоне с «Сервисами Google Play для AR». Здесь можно посмотреть версию без камеры.' : 'Игра рассчитана на телефон. Здесь можно посмотреть версию без камеры.'
  $('go').textContent = kept ? 'Продолжить вечер' : ar ? 'Начать' : 'Посмотреть без камеры'; $('go').disabled = false; $('anew').hidden = !kept; $('anew').onclick = () => { kept = null; localStorage.removeItem(KEPT); $('anew').hidden = true; $('go').onclick() }
  $('go').onclick = () => { if (ar) $('steps').hidden = false; else begin(ar) }; $('set').onclick = () => { $('steps').hidden = true; begin(ar) }; $('i').onclick = () => $('about').hidden = false; $('back').onclick = () => $('about').hidden = true; journal.file().then(f => { if (!f) return; $('journal').hidden = false; $('journal').onclick = () => journal.send(f) })
}

function begin(ar) {
  film.end?.(); sound.wake(); $('go').disabled = true          // first of all, and inside the tap: otherwise an iPhone stays silent all evening
  begin.bell ||= Float32Array.from(chime(), v => v / 32768)
  draw ||= new Draw(gl); (ar ? room(ar) : window_()).catch(e => { facts.errors.push(String(e)); $('why').textContent = e.motion ? 'Без датчиков движения игра не поймёт, где стоит телефон. Обновите страницу, нажмите ещё раз и разрешите доступ к движению.' : e.name === 'NotAllowedError' ? 'Без камеры игра не увидит вашу дверь. Разрешите камеру для этой страницы и нажмите ещё раз.' : 'Не получилось включить камеру: ' + (e.message || e); $('go').onclick = () => location.reload(); $('go').disabled = false; $('start').hidden = false; $('hud').hidden = true })
}
function gather() {
  if (facts.mode !== 'NONE') game.measured(0, null)          // nothing is known of the floor yet, also when an evening goes on after a call
  const each = (list, f) => list.forEach(n => f(n).catch(e => facts.errors.push(String(e))))
  const coming = new Set(PEOPLE), here = n => { coming.delete(n); game.coming([...coming]) }; game.coming(PEOPLE); game.sees(facts.mode === 'NONE' || facts.knows !== null)
  const early = facts.mode === 'NONE' ? null : new Promise(k => { gather.seen = k; setTimeout(k, 60000) })
  const person = async n => { const [b, p] = await Promise.all([once(`models/${n}.glb`), pictures('models/' + n)]); await moves; await draw.addPerson(n, game.join(n, b), p); facts.people++; sound.ready(n).catch(e => facts.errors.push('voice ' + e)); learnToAct(n, await once(`models/acts/${n}.bin`)); facts.acts = (facts.acts || 0) + 1 }
  each(PEOPLE, async n => { if (n !== PEOPLE[0]) await early; try { await person(n) } finally { here(n) } })
  each(PROPS.filter(n => !n.startsWith('fridge')), async n => { await early; await prop(n) }); facts.held = () => [...draw.people.keys()].map(k => k.replace('prop:', ''))
}
const prop = async n => { const [b, t] = await Promise.all([once(`props/${n}.glb`), pictures('props/' + n)]), p = new WebProp(b); await draw.addPerson('prop:' + n, p.take(), t); props.set(n, p); facts.props = props.size }
const CHAPTERS = ['bell', 'machine', 'minutes', 'palace', 'outfit', 'feast', 'cupboard', 'film', 'fridge', 'bunsha', 'repair', 'frosts', 'farewell'], LATER = [
  ['cupboard', at => cold = at < 10 ? Promise.all(PROPS.filter(n => n.startsWith('fridge')).map(prop)) : Promise.resolve()],
  ['bunsha', async () => { const [b, p] = await Promise.all([once('models/frost.glb'), pictures('models/frost')]); await moves; await draw.addPerson('frost', game.join('frost', b), p) }],
  ['repair', async () => { await cold; for (const n of PROPS) if (n.startsWith('fridge')) { props.delete(n); draw.drop('prop:' + n) } }],
]
let cold = null
function supply(chapter) { const k = CHAPTERS.indexOf(chapter); while (LATER.length && CHAPTERS.indexOf(LATER[0][0]) <= k) { const [name, get] = LATER.shift(); get(k).catch(e => facts.errors.push(name + ' ' + e)) } }
gl?.canvas.addEventListener('webglcontextlost', () => { if (game && !facts.finished) setTimeout(() => location.reload(), 300) })
const asked = new URLSearchParams(location.search).get('from'), KEPT = 'evening so far'
let kept = null; try { kept = asked ? null : JSON.parse(localStorage.getItem(KEPT)); if (kept && !(Date.now() - kept.at < 5 * 36e5)) kept = null } catch {}
function keep(t) {
  if (asked || t.finished) { if (!asked && keep.last) { keep.last = ''; localStorage.removeItem(KEPT) } return }
  if (t.chapter === 'bell') return; const now = t.chapter + (chat?.guests.length || 0); if (keep.last === now) return; keep.last = now
  try { localStorage.setItem(KEPT, JSON.stringify({ chapter: t.chapter, at: Date.now(), guests: chat?.guests || kept?.guests || [], log: chat?.log || kept?.log || [] })) } catch {}
}
async function awake() { try { if (!document.hidden) awake.lock = await navigator.wakeLock?.request('screen') } catch (e) { facts.awake = String(e) } }
document.addEventListener('visibilitychange', () => { if (game && !document.hidden) awake() })
const enter = mode => { facts.mode = mode; if (mode !== 'NONE') journal.begin({ mode, can: facts.can, from: asked || kept?.chapter || null }); $('confess').className = mode === 'NONE' ? '' : 'word'; const seed = +new URLSearchParams(location.search).get('seed') || 1 + Math.floor(Math.random() * 1e6); game = new WebEvening(mode, seed, asked || kept?.chapter || null); awake(); $('start').hidden = true; $('hud').hidden = false; gather()
  text('agents.json').then(JSON.parse).then(a => { chat = new Chat({ sound, game, facts, ...a }); if (kept) { chat.guests = kept.guests || []; chat.log = kept.log || [] } return chat.listen() }).catch(e => facts.errors.push('talk ' + e)) }          // without the agents there are only the recorded lines
function furnish(t) {
  for (const p of t.props) { const g = props.get(p.name); if (!g) continue; let world = g.world
    if (p.name === 'time_machine') { world = world.slice(); const turn = (n, axis, a) => { const i = g.part(n); if (i >= 0) world[i] = g.turned(i, axis, a) }, gone = n => { const i = g.part(n); if (i >= 0) world[i] = new Float32Array(16) }
      const at = 11 * 60 + 48 + t.minutes; turn('hand_minute', 2, -(at % 60) / 60 * 2 * Math.PI); turn('hand_hour', 2, -at / 720 * 2 * Math.PI); turn('lever', 0, t.lever * 1.1); for (let i = 0; i < 4; i++) if (!t.flasks.includes(i)) gone('flask' + i); if (!t.lever) gone('lamp_on') }
    t.actors.push({ id: 'prop:' + p.name, root: p.model, world, palettes: [], weights: [] }) }
}
const LESS = [() => gl.sharp = 1.5, () => draw.plain = true, () => gl.sharp = 1.15]
function pace(now) {
  const d = now - (pace.last || now), s = pace.seen ||= []; pace.last = now; if (d <= 0 || d > 700) return          // a pause is not slowness
  s.push(d); pace.sum = (pace.sum || 0) + d; if (pace.sum < 3000) return; const mid = facts.pace = Math.round(s.sort((a, b) => a - b)[s.length >> 1]); s.length = pace.sum = 0
  pace.slow = mid > 45 ? (pace.slow || 0) + 1 : 0; if (pace.slow > 1 && LESS.length) { LESS.shift()(); pace.slow = 0; facts.less = 3 - LESS.length }
}
function mouth() {
  const busy = !!sound.says && sound.alive, v = busy || chat?.current?.sounding ? sound.loud : null
  facts.loudest = Math.max(facts.loudest || 0, v || 0); game.voice(busy, busy ? v : null, sound.heard); mouth.loud = v
}
const see = new URLSearchParams(location.search).has('see') ? await import('./see.js').catch(() => null) : null          // what the phone believes, for finding out what went wrong
async function room(phone) {
  let story = null; const steady = phone === iphone ? new WebFooting() : null; room.steady = steady
  const s = await phone.start({ gl, steady, overlay: document.body, onEnd: () => location.reload(), onFrame: f => {
    if (!story) return
    const watch = (t, ok) => { if (eyesBusy || f.now - lastLook <= 90) return; const p = f.picture(); if (!p) return; lastLook = f.now; eyesBusy = true; daylight.look(p, f.camera); if (!p.ids && ok) game.walls(p.planes); if (p.ids && f.now - (record.dots || 0) > 1000) { record.dots = f.now; journal.note('dots', { size: p.size, leaps: p.leaps, ids: p.ids, cm: Array.from(p.at, x => Math.round(x * 100)) }) } eyes.postMessage({ ...p, now: f.now, camera: f.camera, ok, task: t.task }, [p.rgba.buffer]) }
    if (f.ok) room.good = { eye: f.eye, anchors: f.anchors, now: f.now }
    else if (!f.camera || !room.good && f.now - (room.since ||= f.now) < 20000) return show('hint', f.now - (room.since || f.now) < 9000 ? 'Медленно поводите телефоном, чтобы он осмотрелся' : 'Включите свет поярче и медленно поводите телефоном')
    else { room.good ||= { eye: f.eye, anchors: {}, now: f.now }; const m = Float32Array.from(f.camera); if (!steady) m.set(room.good.eye, 12); f = { ...f, camera: m, view: inverse(m), eye: [m[12], m[13], m[14]], anchors: steady ? f.anchors : room.good.anchors, lost: true } }
    if (steady) { game.loose(!!f.lost, steady.leaps, 1 / f.proj[0]); game.ground(steady.ground); facts.size = steady.size; facts.leaps = steady.leaps }
    mouth(); const got = news; news = null; const t = room.last = game.tick(f.now, f.camera, f.anchors, got)
    for (const e of t.effects) if (e.kind === 'anchor') story.anchor(f.xr, e); else if (e.kind === 'drop') story.drop(e.id)
      else if (e.kind === 'gather' && steady) { const c = Float32Array.from(e.camera); steady.gather(c); f = { ...f, camera: c, view: inverse(c), eye: [c[12], c[13], c[14]] }; if (room.good) room.good.eye = f.eye; facts.gathered = (facts.gathered || 0) + 1; journal.note('gather', { chapter: t.chapter, at: f.eye }) }
    if (t.useDepth) { const d = f.depth(); if (d) draw.setDepth(d) }
    watch(t, !f.lost)
    record(t, f); if (see) { facts.door = game.door(); see.draw(t, f, facts, f.dots?.()) }
    if (t.paper && f.now - (room.paper || 0) > 350) { const p = f.paper(); if (p) { const j = draw.leaf.photograph(p, f, t.paper); if (j) { room.paper = f.now; facts.leaf = j; game.photographed(j.handle, j.from, j.to) } } }
    sound.shut(t.outside); sound.hum(t.hum)
    if (t.ajar?.bang) slam(); if (t.ajar && !room.ajar) clink(.5); room.ajar = !!t.ajar
    facts.actors = t.actors.length; furnish(t); const l = daylight.light; draw.frame(t, { ...f, light: f.light ? { ...f.light, grain: l?.grain, lift: l?.lift } : l || undefined }); tell(t, f, true)
  } })
  story = s; enter(s.hasDepth ? 'DEPTH' : 'CAMERA'); watch()
}
function watch() {
  eyes = new Worker('eyes-2bc9ae19.js' + location.hash, { type: 'module' }); eyes.onerror = e => { facts.errors.push('eyes ' + e.message); seen() }; const seen = () => { game.sees(true); gather.seen?.() }
  eyes.onmessage = ({ data }) => { eyesBusy = false; if (data.why) facts.errors.push('eyes ' + data.why); if (data.ready) { facts.knows = data.knows; seen(); return }
    const p = data.news, steady = room.steady; if (p) facts.floors = p.floors
    if (p && (!steady || p.leaps === steady.leaps)) { if (p.bare) { game.bare(p.bare); facts.bare = p.bare.length / 2; facts.free = p.bare } if (p.clutter) { game.clutter(p.clutter); facts.taken = p.clutter; facts.clutter = p.clutter.length / 2 } }
    if (p?.tiles) { const n = p.tiles.length / 2; watch.since ||= p.now; steady?.floor(p.ground, n >= 6, p.size ?? 1); if (!steady || Math.abs(p.size / steady.size - 1) < 1e-4) game.measured(Math.min(!steady || steady.fits ? 1 : .9, n / (p.now - watch.since > 45000 ? 6 : 12)), p.tiles) } else if (p) game.measured(p.ground != null ? 1 : 0, null)
    if (p?.floorSeen != null) { facts.ground = p.ground; facts.floorSeen = p.floorSeen; facts.dots = p.dots; game.walls(facts.walls = p.walls) } if (p && !(news && (news.event || news.anchorAt) && !p.event && !p.anchorAt)) news = p; if (p) { facts.news = p; const now = performance.now(); if (p.event || p.anchorAt || now - (record.eyes || 0) > 250) { record.eyes = now; journal.note('eyes', { task: p.task, phase: p.phase, detail: p.detail, event: p.event?.kind, cues: p.cues, at: p.anchorAt }) } if (p.detail.startsWith('somebody')) facts.somebody = p.detail } }
  eyes.postMessage({ open: true })
}

function record(t, f) {
  const r = facts.reality || {}, h = t.hud, now = f.now; journal.note('story', { chapter: t.chapter, task: t.task, title: h.title, hint: h.hint, word: h.confess, facing: t.facing }); if (t.said.length) journal.note('said', t.said)
  if (facts.errors.length > (record.errors || 0)) { journal.note('trouble', facts.errors.slice(record.errors || 0)); record.errors = facts.errors.length }
  if (now - (record.phone || 0) > 200) { record.phone = now; const c = f.camera; journal.note('phone', { status: r.status, why: r.why, lost: !!f.lost, eye: f.eye, right: [c[0], c[1], c[2]], up: [c[4], c[5], c[6]], raw: r.at && [r.at.x, r.at.y, r.at.z], size: facts.size, leaps: facts.leaps }) }
  if (now - (record.room || 0) > 1000) { record.room = now; const d = game.door(); journal.note('room', { floor: facts.ground, on: facts.floorSeen, dots: facts.dots, pace: facts.pace, door: d && { at: [d.at[12], d.at[13], d.at[14]], back: [d.at[8], d.at[10]], wide: d.wide, high: d.high }, talk: facts.talk?.state, mic: facts.talk?.mic, people: t.actors.filter(a => !a.id.startsWith('prop:')).map(a => [a.id, a.root[12], a.root[13], a.root[14]]) }) }
}

async function window_() {
  await new Promise(k => { const s = document.createElement('script'); s.src = 'flat-a9c49d74.js'; s.onload = s.onerror = k; document.head.append(s) }); const paint = window.paintFlat?.(gl), T = Math.tan(33 * Math.PI / 180); let met = false
  enter('NONE')
  requestAnimationFrame(function step(now) {
    requestAnimationFrame(step); const c = gl.canvas, k = Math.min(gl.sharp || 2, devicePixelRatio), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
    mouth(); const t = game.tick(now, IDENTITY, null, null), y = 1 / Math.tan(33 * Math.PI / 180), n = .05, far = 30
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(.13, .10, .15, 1); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    if (paint) { const v = t.fixed.view, shut = !met || /door/.test(t.task || ''); met ||= t.task === 'front-door'; window.phone.angle += ((shut ? 0 : 1.45) - window.phone.angle) * .05; paint({ eye: Array.from(t.fixed.eye), turn: Float32Array.of(v[0], v[4], v[8], v[1], v[5], v[9], v[2], v[6], v[10]), tx: T * w / h, ty: T }, w, h, 1) }
    const f = { view: t.fixed.view, eye: t.fixed.eye, proj: Float32Array.of(y * h / w, 0, 0, 0, 0, y, 0, 0, 0, 0, far / (n - far), -1, 0, 0, n * far / (n - far), 0), size: [w, h] }
    facts.actors = t.actors.length; furnish(t); draw.frame(t, f); tell(t, f)
  })
}

function beside(t, f) {
  const at = (sound.says || chat?.current?.sounding) && t.hud.look; let s = 0
  if (at) { const v = m4(f.view, at), c = m4(f.proj, v); if (!(c[3] > .05 && Math.abs(c[0] / c[3]) < (beside.shown ? .85 : 1.02))) s = v[0] < 0 ? -1 : 1 }
  const now = performance.now(); if (s !== beside.was) { beside.was = s; beside.since = now } if (s === 0 || now - beside.since > 350) beside.shown = s; return beside.shown || 0
}
function tell(t, f, turns) {
  pace(performance.now()); facts.frames++; facts.task = t.task; facts.minutes = t.minutes; keep(t); supply(asked && t.chapter === 'bell' || kept && t.chapter === 'bell' ? asked || kept.chapter : t.chapter); const h = t.hud
  show('title', h.title); const astray = turns && f.lost && !facts.knows && f.now - room.good.now > 6000 && !h.subtitle && !h.hint && /cupboard|fridge/.test(t.task || ''); show('hint', astray ? 'Медленно поводите телефоном, чтобы он осмотрелся' : turns && facts.knows === null && h.title === 'Телефон учится видеть' && facts.sight < 1 ? `${h.hint} (${Math.round(facts.sight * 100)}%)` : h.hint); chat?.frame(t, !!sound.says || !!h.subtitle, mouth.loud); show('subtitle', h.subtitle || chat?.caption); show('notice', (tell.since ||= performance.now()) + 15000 > performance.now() ? h.notice : ''); show('confess', h.confess)
  if (turns) { const s = beside(t, f), k = s < 0 ? 'left' : s > 0 ? 'right' : ''; if (tell.side !== k) { tell.side = k; $('subtitle').className = k; facts.side = k } }
  $('bar').hidden = !(h.progress > 0); $('bar').firstElementChild.style.width = h.progress * 100 + '%'
  if (turns && chat) { const on = !!facts.talk?.mic, e = $('ears'), now = on ? (chat.on ? 'hot' : 'on') : chat.deaf ? 'off' : ''; if (e.className !== now) { e.className = now; e.textContent = on ? 'Вас слышат' : 'Микрофон выключен. Коснитесь, чтобы герои вас слышали'; e.hidden = !now } }
  show('clock', t.minutes === 12 && t.lever >= 1 ? '00:00' : `23:${48 + Math.min(11, t.minutes)}`)
  const c = t.choices.join('|'); if (tell.choices !== c) { tell.choices = c; $('choices').hidden = !c; $('choices').replaceChildren(...t.choices.map((x, i) => { const b = document.createElement('button'); b.textContent = x; b.onclick = () => game.pick(i); return b })) }
  if (t.finished && !facts.finished) { facts.finished = true; setTimeout(() => { $('end').hidden = false; $('hud').classList.add('over') }, 2500) }
  for (const e of t.effects) if (e.kind === 'bell' && t.task === 'last-door') knock(); else if (e.kind === 'bell') sound.ring(begin.bell, chimeRate()); else if (e.kind === 'buzz') navigator.vibrate?.(60); else if (e.kind === 'music') { facts.music = e.id; if (e.id) sound.play(e.id); else sound.fade() }
  for (const id of t.said) say(id, h.subtitle)
}
function clink(loud = 1) {
  const r = sound.at.sampleRate, c = new Float32Array(r * .7 | 0)
  for (let k = 0; k < 5; k++) { const at = (.02 + .09 * k + .05 * Math.random()) * r | 0, f = 2300 + 1900 * Math.random(), a = loud * .10 * (1 - k * .15); for (let i = 0; i < r * .25 && at + i < c.length; i++) { const x = i / r; c[at + i] += a * Math.exp(-x * 26) * (Math.sin(x * 6.283 * f) + .5 * Math.sin(x * 6.283 * f * 2.63)) } }
  sound.ring(c, r)
}
function slam() {
  const r = sound.at.sampleRate, c = new Float32Array(r * .5 | 0); for (let i = 0; i < c.length; i++) { const x = i / r; c[i] = Math.exp(-x * 24) * (.8 * Math.sin(x * 6.283 * (78 - 60 * x)) + .3 * Math.sin(x * 6.283 * 171)) + (Math.random() * 2 - 1) * .35 * Math.exp(-x * 120) }
  sound.ring(c, r); clink()
}
function knock() {
  facts.knocked = true; const r = sound.at.sampleRate, c = new Float32Array(r * 1.4 | 0)
  for (const at of [0, .32, .64]) for (let i = 0, o = at * r | 0; i < r * .22; i++) { const x = i / r; c[o + i] += Math.exp(-x * 38) * (.7 * Math.sin(x * 6.283 * 128) + .35 * Math.sin(x * 6.283 * 291)) + (Math.random() * 2 - 1) * .3 * Math.exp(-x * 260) }
  sound.ring(c, r)
}
const m4 = (m, p) => [0, 1, 2, 3].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i] * (p[3] ?? 1))
$('ears').onclick = () => { sound.wake(); chat?.listen() }
$('confess').onclick = () => { game?.playerSaysDone(); facts.word = (facts.word || 0) + 1 }; $('again').onclick = () => location.reload()

async function say(id, words) {
  facts.said = id; window.speechSynthesis?.cancel(); const done = await sound.say(id).catch(e => { facts.errors.push('voice ' + e); return null })
  if (done === null && window.SpeechSynthesisUtterance) { const u = new SpeechSynthesisUtterance(words); u.lang = 'ru-RU'; speechSynthesis.speak(u) }
}
$('tap').onclick = () => { sound.retry(); $('tap').hidden = true }; sound.onTrouble = s => { $('tap').hidden = !s }; addEventListener('pointerup', () => { if (sound.at && sound.at.state !== 'running') sound.wake() })
prepare(); film()
