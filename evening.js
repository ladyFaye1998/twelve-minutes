import { WebEvening, WebProp, learnToMove, learnToAct, learnToSpeak, chime, chimeRate } from './core/core.mjs'
import { Draw } from './draw.js'
import { Chat } from './chat.js'
import { Sound } from './sound.js'
import { load, open, text, fetchAll } from './files.js'
import * as android from './android.js'
import * as iphone from './iphone.js'
const $ = id => document.getElementById(id), show = (id, text) => { const e = $(id); if (e.textContent !== (text || '')) e.textContent = text || ''; e.hidden = !text }
const gl = $('view').getContext('webgl2', { alpha: true, antialias: true, xrCompatible: true }), IDENTITY = Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)
const facts = window.facts = { mode: '', people: 0, knows: null, errors: [], frames: 0, news: null }        // for tests and for tracing trouble on a phone
addEventListener('error', e => facts.errors.push(String(e.message))); addEventListener('unhandledrejection', e => facts.errors.push(String(e.reason)))

const sound = new Sound(facts)
let chat = null, game, draw, eyes, eyesBusy = true, lastLook = 0, news = null
const PEOPLE = ['ulyana', 'shurik', 'tsar', 'miloslavsky', 'yakin', 'zina', 'bunsha'], PROPS = ['chambers', 'breach', 'beard', 'frost_hat', 'minute', 'stand', 'time_machine', 'sack', 'flask_amber', 'flask_blue', 'flask_green', 'flask_spark'], props = new Map()
const moves = Promise.all([load('models/moves.bin').then(learnToMove), text('evening/lines.json').then(learnToSpeak)]).catch(e => facts.errors.push('moves ' + e))

async function prepare() {
  if (!await open) { $('why').textContent = 'Ссылка неполная: в ней не хватает кода после знака #. Откройте её целиком, как она была прислана.'; $('go').hidden = true; return }
  fetchAll(x => { $('ready').hidden = false; $('ready').textContent = x < 1 ? `Загружаю вечер на телефон: ${Math.round(x * 100)}%` : 'Весь вечер уже в телефоне' }, ['vision/labels.txt', 'vision/vocab.bin', 'vision/vision.onnx', 'ort/ort.wasm.min.mjs', 'ort/ort-wasm-simd-threaded.mjs', 'ort/ort-wasm-simd-threaded.wasm']).catch(() => {})
  if (!gl) { $('why').textContent = 'Этот браузер не умеет показывать объёмную картинку. Откройте ссылку в свежем Chrome или Safari.'; return }
  const ar = await android.possible() ? android : await iphone.possible() ? iphone : null, apple = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  facts.can = ar === android ? 'android' : ar ? 'engine' : 'none'; $('credit').hidden = ar !== iphone
  $('why').textContent = ar ? '' : apple ? 'Этот iPhone или этот браузер не умеет отслеживать комнату. Откройте ссылку в Safari и обновите iOS. Здесь можно посмотреть версию без камеры.'
    : /Android/.test(navigator.userAgent) ? 'Чтобы игра увидела вашу дверь, откройте ссылку в Chrome на телефоне с «Сервисами Google Play для AR». Здесь можно посмотреть версию без камеры.' : 'Игра рассчитана на телефон. Здесь можно посмотреть версию без камеры.'
  $('go').textContent = ar ? 'Начать' : 'Посмотреть без камеры'; $('go').disabled = false; $('go').onclick = () => begin(ar)
}

function begin(ar) {
  sound.wake(); $('go').disabled = true          // first of all, and inside the tap: otherwise an iPhone stays silent all evening
  begin.bell ||= Float32Array.from(chime(), v => v / 32768)
  draw ||= new Draw(gl); (ar ? room(ar) : window_()).catch(e => { facts.errors.push(String(e)); $('why').textContent = e.motion ? 'Без датчиков движения игра не поймёт, где стоит телефон. Обновите страницу, нажмите ещё раз и разрешите доступ к движению.' : e.name === 'NotAllowedError' ? 'Без камеры игра не увидит вашу дверь. Разрешите камеру для этой страницы и нажмите ещё раз.' : 'Не получилось включить камеру: ' + (e.message || e); $('go').disabled = false; $('start').hidden = false; $('hud').hidden = true })
}
function gather() {
  const each = (list, f) => list.forEach(n => f(n).catch(e => facts.errors.push(String(e))))
  each(PEOPLE, async n => { const b = await load(`models/${n}.glb`); await moves; await draw.addPerson(n, game.join(n, b)); facts.people++; sound.ready(n).catch(e => facts.errors.push('voice ' + e)); learnToAct(n, await load(`models/acts/${n}.bin`)); facts.acts = (facts.acts || 0) + 1 })
  each(PROPS, async n => { const p = new WebProp(await load(`props/${n}.glb`)); await draw.addPerson('prop:' + n, p.look); props.set(n, p); facts.props = props.size })
}
const enter = mode => { facts.mode = mode; const seed = +new URLSearchParams(location.search).get('seed') || 1 + Math.floor(Math.random() * 1e6); game = new WebEvening(mode, seed); $('start').hidden = true; $('hud').hidden = false; gather()
  text('agents.json').then(JSON.parse).then(a => { chat = new Chat({ sound, game, facts, ...a }); return chat.listen() }).catch(e => facts.errors.push('talk ' + e)) }          // without the agents there are only the recorded lines
function furnish(t) {
  for (const p of t.props) { const g = props.get(p.name); if (!g) continue; let world = g.world
    if (p.name === 'time_machine') { world = world.slice(); const turn = (n, axis, a) => { const i = g.part(n); if (i >= 0) world[i] = g.turned(i, axis, a) }, gone = n => { const i = g.part(n); if (i >= 0) world[i] = new Float32Array(16) }
      const at = 11 * 60 + 48 + t.minutes; turn('hand_minute', 2, -(at % 60) / 60 * 2 * Math.PI); turn('hand_hour', 2, -at / 720 * 2 * Math.PI); turn('lever', 0, t.lever * 1.1); for (let i = 0; i < 4; i++) if (!t.flasks.includes(i)) gone('flask' + i); if (!t.lever) gone('lamp_on') }
    t.actors.push({ id: 'prop:' + p.name, root: p.model, world, palettes: [], weights: [] }) }
}
function mouth() {
  const busy = !!sound.says, v = busy || chat?.current?.sounding ? sound.loud : null
  facts.loudest = Math.max(facts.loudest || 0, v || 0); game.voice(busy, busy ? v : null, sound.heard); mouth.loud = v
}
async function room(phone) {
  let story = null
  const s = await phone.start({ gl, overlay: document.body, onEnd: () => location.reload(), onFrame: f => {
    if (!story) return; if (!f.ok) { show('hint', phone === iphone ? 'Медленно подвигайте телефон вперёд-назад и в стороны: он измеряет комнату' : 'Медленно поводите телефоном, чтобы он осмотрелся'); return }
    mouth(); const got = news; news = null; const t = game.tick(f.now, f.camera, f.anchors, got)
    for (const e of t.effects) if (e.kind === 'anchor') story.anchor(f.xr, e); else if (e.kind === 'drop') story.drop(e.id)
    if (t.useDepth) { const d = f.depth(); if (d) draw.setDepth(d) }
    if (!eyesBusy && f.now - lastLook > 90) { const p = f.picture(); if (p) { lastLook = f.now; eyesBusy = true; game.walls(p.planes); eyes.postMessage({ ...p, now: f.now, camera: f.camera, ok: true, task: t.task }, [p.rgba.buffer]) } }
    facts.actors = t.actors.length; furnish(t); draw.frame(t, f); tell(t, f)
  } })
  story = s; enter(s.hasDepth ? 'DEPTH' : 'CAMERA'); watch()
}
function watch() {
  eyes = new Worker('eyes.js' + location.hash, { type: 'module' }); eyes.onerror = e => facts.errors.push('eyes ' + e.message)
  eyes.onmessage = ({ data }) => { eyesBusy = false; if (data.why) facts.errors.push('eyes ' + data.why); if (data.ready) { facts.knows = data.knows; return }
    const p = data.news; if (p?.clutter) { game.clutter(p.clutter); facts.clutter = p.clutter.length / 2 } if (p && !(news && (news.event || news.anchorAt) && !p.event && !p.anchorAt)) news = p; if (p) facts.news = p }
  eyes.postMessage({ open: true })
}

async function window_() {
  enter('NONE')
  requestAnimationFrame(function step(now) {
    requestAnimationFrame(step); const c = gl.canvas, k = Math.min(2, devicePixelRatio), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
    mouth(); const t = game.tick(now, IDENTITY, null, null), y = 1 / Math.tan(33 * Math.PI / 180), n = .05, far = 30
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(.13, .10, .15, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    const f = { view: t.fixed.view, eye: t.fixed.eye, proj: Float32Array.of(y * h / w, 0, 0, 0, 0, y, 0, 0, 0, 0, far / (n - far), -1, 0, 0, n * far / (n - far), 0), size: [w, h] }
    facts.actors = t.actors.length; furnish(t); draw.frame(t, f); tell(t, f)
  })
}

function tell(t, f) {
  facts.frames++; facts.task = t.task; facts.minutes = t.minutes; const h = t.hud
  show('title', h.title); show('hint', h.hint); chat?.frame(t, !!sound.says || !!h.subtitle, mouth.loud); show('subtitle', h.subtitle || chat?.caption); show('notice', (tell.since ||= performance.now()) + 15000 > performance.now() ? h.notice : ''); show('confess', h.confess)
  $('bar').hidden = !(h.progress > 0); $('bar').firstElementChild.style.width = h.progress * 100 + '%'
  const pts = h.outline.map(p => { const v = m4(f.view, p), c = m4(f.proj, v); return c[3] > .05 ? [(c[0] / c[3] * .5 + .5) * innerWidth, (.5 - c[1] / c[3] * .5) * innerHeight].map(Math.round).join() : null })
  const o = $('outline'); o.setAttribute('points', pts.includes(null) ? '' : pts.join(' ')); o.setAttribute('class', h.sure ? 'sure' : '')
  show('clock', t.minutes === 12 && t.lever >= 1 ? '00:00' : `23:${48 + Math.min(11, t.minutes)}`)
  const c = t.choices.join('|'); if (tell.choices !== c) { tell.choices = c; $('choices').hidden = !c; $('choices').replaceChildren(...t.choices.map((x, i) => { const b = document.createElement('button'); b.textContent = x; b.onclick = () => game.pick(i); return b })) }
  if (t.finished && !facts.finished) { facts.finished = true; setTimeout(() => { $('end').hidden = false }, 2500) }
  for (const e of t.effects) if (e.kind === 'bell' && t.task === 'last-door') knock(); else if (e.kind === 'bell') sound.ring(begin.bell, chimeRate()); else if (e.kind === 'buzz') navigator.vibrate?.(60); else if (e.kind === 'music') { facts.music = e.id; if (e.id) sound.play(e.id); else sound.fade() }
  for (const id of t.said) say(id, h.subtitle)
}
function knock() {
  facts.knocked = true; const r = sound.at.sampleRate, c = new Float32Array(r * 1.4 | 0)
  for (const at of [0, .32, .64]) for (let i = 0, o = at * r | 0; i < r * .22; i++) { const x = i / r; c[o + i] += Math.exp(-x * 38) * (.7 * Math.sin(x * 6.283 * 128) + .35 * Math.sin(x * 6.283 * 291)) + (Math.random() * 2 - 1) * .3 * Math.exp(-x * 260) }
  sound.ring(c, r)
}
const m4 = (m, p) => [0, 1, 2, 3].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i] * (p[3] ?? 1))
$('confess').onclick = () => game?.playerSaysDone(); $('again').onclick = () => location.reload()

async function say(id, words) {
  facts.said = id; window.speechSynthesis?.cancel(); const done = await sound.say(id).catch(e => { facts.errors.push('voice ' + e); return null })
  if (done === null && window.SpeechSynthesisUtterance) { const u = new SpeechSynthesisUtterance(words); u.lang = 'ru-RU'; speechSynthesis.speak(u) }
}
$('tap').onclick = () => { sound.wake(); $('tap').hidden = true }; sound.onTrouble = s => { $('tap').hidden = !s }; addEventListener('pointerup', () => { if (sound.at && sound.at.state !== 'running') sound.wake() })
prepare()
