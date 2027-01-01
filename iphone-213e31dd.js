import { Lens, lens } from './android-3f1ef63f.js'
let loading
const engine = () => loading ||= new Promise((ok, no) => {
  if (window.XR8) return ok(window.XR8)
  const s = document.createElement('script'); s.src = 'xr/xr.js'; s.async = true; s.dataset.preloadChunks = 'slam'
  addEventListener('xrloaded', () => ok(window.XR8), { once: true }); s.onerror = () => no(new Error('xr.js не загрузился')); document.head.append(s)
})
const phone = () => /iPhone|iPad|Android/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const possible = async () => { if (!phone() || !navigator.mediaDevices?.getUserMedia) return false; try { return (await engine()).XrDevice.isDeviceBrowserCompatible() } catch { return false } }

const motion = () => Promise.all([window.DeviceMotionEvent, window.DeviceOrientationEvent].map(e => e?.requestPermission ? e.requestPermission() : 'granted')).then(a => { if (a.some(x => x !== 'granted')) throw Object.assign(new Error('движение'), { name: 'NotAllowedError', motion: true }) })

let way = null, wayAt = 0
const listen = () => addEventListener('deviceorientation', ({ alpha, beta, gamma }) => { if (alpha == null || beta == null || gamma == null) return
  const [a, b, c] = [alpha, beta, gamma].map(x => x * Math.PI / 180), x = Math.cos(a) * Math.sin(c) + Math.sin(a) * Math.sin(b) * Math.cos(c), y = Math.sin(a) * Math.sin(c) - Math.cos(a) * Math.sin(b) * Math.cos(c); way = Math.atan2(x, -y); wayAt = performance.now() })

export async function start({ gl, onFrame, steady, onEnd, scale = 'absolute' }) {
  const asked = motion(); await asked; listen(); const XR8 = await engine(), view = gl.canvas
  const under = document.createElement('canvas'); under.id = 'lens'; view.before(under); const look = new Lens(gl), seen = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, seen); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
  let sharp; const size = () => { sharp = gl.sharp; for (const c of [under, view]) { const k = Math.min(c === view && sharp || 2, devicePixelRatio), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h } } }
  size(); addEventListener('resize', size)
  const anchors = {}; let real = null, why = null, gone = 0, anew = 0, times = 0, going = false; const anews = []
  const media = navigator.mediaDevices, ask = media.getUserMedia; media.getUserMedia = c => ask.call(media, c).catch(e => { why = e; throw e })
  XR8.XrController.configure({ scale, enableWorldPoints: scale === 'absolute' })
  const run = () => XR8.run({ canvas: under, allowedDevices: XR8.XrConfig.device().MOBILE }); let resting = false
  const ready = new Promise((ok, no) => {
    const fail = e => no(e instanceof Error ? e : new Error(String(e?.message || e)))
    XR8.addCameraPipelineModules([XR8.GlTextureRenderer.pipelineModule(), XR8.XrController.pipelineModule(), {
      name: 'behind-the-door',
      onCameraStatusChange: ({ status }) => { if (status === 'failed' && !resting) { if (going) onEnd?.(); else fail(why || new Error('камера не ответила')) } },
      onStart: () => { XR8.XrController.updateCameraProjectionMatrix({ origin: { x: 0, y: 1.45, z: 0 }, facing: { w: 1, x: 0, y: 0, z: 0 } }); ok() },
      onUpdate: ({ processCpuResult }) => { real = processCpuResult.reality || null; if (real && window.facts) facts.reality = { status: real.trackingStatus, why: real.trackingReason, at: real.position, lens: real.intrinsics && Array.from(real.intrinsics) } },
      onRender: () => frame(performance.now()),
      onException: e => { if (going && e === why) onEnd?.(); else fail(e) },
    }])
    run()
  })
  document.addEventListener('visibilitychange', () => { if (!resting) document.hidden ? XR8.pause() : XR8.resume() })

  let drawn = 0, drawnFor = ''
  function frame(now) {
    if (resting) return
    const q = real?.position, t = real?.rotation, it = q && t ? [q.x, q.y, q.z, t.x, t.y, t.z, t.w].join() : ''; if (it && it === drawnFor && now - drawn < 30 && sharp === gl.sharp) return; drawn = now; drawnFor = it
    if (sharp !== gl.sharp) size()
    const w = view.width, h = view.height; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    if (!real?.rotation || !real.intrinsics) return onFrame({ now, ok: false })
    const ok = real.trackingStatus === 'NORMAL', raw = matrix(real.position, real.rotation), turn = way !== null && now - wayAt < 500 ? way : null, m = steady ? steady.take(raw, now, ok, turn) : raw, p = projection(real.intrinsics), eye = [m[12], m[13], m[14]]
    if (ok) gone = 0; else gone ||= now
    if (steady?.settled && turn !== null && gone && now - gone > 6000 && now - anew > 15000 && anews.filter(t => now - t < 240000).length < 8) { anew = now; anews.push(now); times++; if (window.facts) facts.anew = times; try { XR8.XrController.recenter() } catch (e) { window.facts?.errors.push('recenter ' + e.message) } }
    const paper = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, seen); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, under); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); return seen }
    const picture = () => {
      const pw = 480, ph = Math.round(pw * h / w / 2) * 2; paper()
      const rgba = look.read(seen, pw, ph); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h)
      const l = real.worldPoints || [], ids = new Int32Array(l.length), at = new Float32Array(l.length * 3); l.forEach((q, i) => { ids[i] = typeof q.id === 'number' ? q.id % 2147483647 : [...String(q.id)].reduce((h, c) => h * 31 + c.charCodeAt(0) | 0, 7); at[i * 3] = q.position.x; at[i * 3 + 1] = q.position.y; at[i * 3 + 2] = q.position.z })
      steady?.points(at); return { ids, at, size: steady?.size, leaps: steady?.leaps, lifts: steady?.lifts, ground: steady?.settled ? steady.ground : null, rgba, w: pw, h: ph, k: lens(p, pw, ph), depth: null, planes: [{ center: [eye[0], 0, eye[2]], normal: [0, 1, 0], halfX: 3, halfZ: 3, label: 'FLOOR' }], anchors: { ...anchors } }
    }
    if (window.facts?.peek) { const q = picture(), at = y => q.rgba[(y * q.w + (q.w >> 1)) * 4]; facts.look = [at(20), at(q.h - 20)]; facts.peek = false }        // for tests: brightness at the top and at the bottom
    onFrame({ now, xr: true, ok, under, camera: m, view: inverse(m), proj: p, eye, size: [w, h], anchors: { ...anchors }, depth: () => null, picture, paper, dots: () => { const l = Float32Array.from((real.worldPoints || []).flatMap(q => [q.position.x, q.position.y, q.position.z])); return steady ? steady.points(l) : l } })
  }
  await ready; going = true
  return { hasDepth: false, end: () => XR8.stop(),
    rest: yes => { if (resting === yes) return; resting = yes; under.hidden = yes; if (yes) { XR8.stop(); real = null } else setTimeout(() => { if (!resting) run() }, 350) },         // Android gives a camera away only when the other one has quite closed
    anchor: (_, e) => { steady?.settle(); anchors[e.id] = matrix({ x: e.at[0], y: e.at[1], z: e.at[2] }, { x: e.turn[0], y: e.turn[1], z: e.turn[2], w: e.turn[3] }) }, drop: id => { delete anchors[id] } }
}

export function matrix(p, { x, y, z, w }) {
  return Float32Array.of(1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y), 0, 2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x), 0, 2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y), 0, p.x, p.y, p.z, 1)
}
export function inverse(m) {
  const r = new Float32Array(16); for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) r[j * 4 + i] = m[i * 4 + j]; r[12 + i] = -(m[i * 4] * m[12] + m[i * 4 + 1] * m[13] + m[i * 4 + 2] * m[14]) } r[15] = 1; return r
}
export function projection(k, near = .05, far = 30) { const p = Float32Array.from(k); p[10] = (far + near) / (near - far); p[11] = -1; p[14] = 2 * far * near / (near - far); p[15] = 0; return p }
