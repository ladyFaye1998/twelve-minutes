export const possible = async () => !!navigator.xr && await navigator.xr.isSessionSupported('immersive-ar').catch(() => false)

export async function start({ gl, overlay, onFrame, onEnd, steady }) {
  if (steady) return firmly({ gl, overlay, onFrame, onEnd, steady })
  const session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['local', 'camera-access', 'dom-overlay'], optionalFeatures: ['depth-sensing', 'plane-detection', 'anchors', 'light-estimation'], domOverlay: { root: overlay },
    depthSensing: { usagePreference: ['cpu-optimized'], dataFormatPreference: ['luminance-alpha', 'unsigned-short'], depthTypeRequest: ['raw', 'smooth'] } })
  await gl.makeXRCompatible(); const layer = new XRWebGLLayer(session, gl); await session.updateRenderState({ baseLayer: layer, depthNear: .05, depthFar: 30 })
  const room = await session.requestReferenceSpace('local'), camera = new XRWebGLBinding(session, gl), look = new Lens(gl), print = new Print(gl), anchors = new Map()
  const probe = await session.requestLightProbe?.().catch(() => null), hasDepth = [...(session.enabledFeatures || [])].includes('depth-sensing')
  session.addEventListener('end', onEnd)
  const where = f => { const o = {}; for (const [id, a] of anchors) { const p = a && f.trackedAnchors?.has(a) && f.getPose(a.anchorSpace, room); if (p) o[id] = p.transform.matrix } return o }
  session.requestAnimationFrame(function step(now, f) {
    session.requestAnimationFrame(step); const pose = f.getViewerPose(room), view = pose?.views[0], port = view && layer.getViewport(view)
    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (!view) return onFrame({ now, ok: false })
    const p = view.projectionMatrix, m = view.transform.matrix, live = where(f); gl.viewport(port.x, port.y, port.width, port.height)
    onFrame({ now, xr: f, ok: !pose.emulatedPosition, camera: m, view: view.transform.inverse.matrix, proj: p, eye: [m[12], m[13], m[14]], size: [port.width, port.height], anchors: live, light: light(probe && f.getLightEstimate?.(probe)),
      depth: () => depth(f, view),
      paper: () => view.camera ? camera.getCameraImage(view.camera) : null,
      print: guests => { const c = view.camera; if (!c) return null; const out = print.take(camera.getCameraImage(c), port.width, port.height, guests); gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.viewport(port.x, port.y, port.width, port.height); return out },
      picture: () => { const c = view.camera; if (!c) return null; const w = 480, h = Math.round(w * c.height / c.width / 2) * 2, rgba = look.read(camera.getCameraImage(c), w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.viewport(port.x, port.y, port.width, port.height)
        return { rgba, w, h, k: lens(p, w, h), depth: depth(f, view), planes: planes(f), anchors: live } } })
  })
  function planes(f) { return [...(f.detectedPlanes || [])].flatMap(q => { const at = f.getPose(q.planeSpace, room)?.transform.matrix; if (!at || !q.polygon.length) return []
    const xs = q.polygon.map(v => v.x), zs = q.polygon.map(v => v.z), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs), x = (a + b) / 2, z = (c + d) / 2
    return [{ center: [0, 1, 2].map(i => at[12 + i] + at[i] * x + at[8 + i] * z), normal: [at[4], at[5], at[6]], halfX: (b - a) / 2, halfZ: (d - c) / 2, label: { wall: 'WALL', door: 'DOOR', window: 'WINDOW', floor: 'FLOOR' }[q.semanticLabel] || 'UNKNOWN' }] }) }
  return { hasDepth, end: () => session.end(),
    anchor: async (f, e) => { anchors.set(e.id, null); try { const a = await f.createAnchor(new XRRigidTransform({ x: e.at[0], y: e.at[1], z: e.at[2] }, { x: e.turn[0], y: e.turn[1], z: e.turn[2], w: e.turn[3] }), room); if (anchors.get(e.id) === null) anchors.set(e.id, a); else a.delete() } catch { anchors.delete(e.id) } },
    drop: id => { anchors.get(id)?.delete(); anchors.delete(id) } }
}

async function firmly({ gl, overlay, onFrame, onEnd, steady }) {
  const session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['local', 'camera-access', 'dom-overlay'], optionalFeatures: ['hit-test', 'plane-detection'], domOverlay: { root: overlay } })
  try {
    await gl.makeXRCompatible()
    let layer = new XRWebGLLayer(session, gl, { framebufferScaleFactor: .5 }); const full = layer.framebufferWidth * 2 || 0, scale = full > WIDE ? WIDE / full : 1; layer = new XRWebGLLayer(session, gl, { framebufferScaleFactor: scale })
    await session.updateRenderState({ baseLayer: layer, depthNear: .05, depthFar: 30 })
    const room = await session.requestReferenceSpace('local'), camera = new XRWebGLBinding(session, gl), look = new Lens(gl), print = new Print(gl), anchors = {}, rays = []; let fewer = false, planesAt = 0, last = null; const gyro = new Gyro()
    room.addEventListener?.('reset', () => steady.torn = true)
    if (session.requestHitTestSource && window.XRRay) session.requestReferenceSpace('viewer').then(space => { for (const y of [-.95, -.55, -.15]) for (const x of [0, -.28, .28]) { const l = Math.hypot(x, y, 1), o = { space, offsetRay: new XRRay({ x: 0, y: 0, z: 0, w: 1 }, { x: x / l, y: y / l, z: -1 / l, w: 0 }) }; session.requestHitTestSource({ ...o, entityTypes: ['plane', 'point'] }).catch(() => session.requestHitTestSource(o)).then(r => { if (fewer && rays.length > 2) r.cancel?.(); else rays.push(r) }).catch(() => {}) } }).catch(() => {})
    if (window.facts) facts.reality = { status: 'ARCore', why: `rays ${!!session.requestHitTestSource}, planes ${[...(session.enabledFeatures || [])].includes('plane-detection')}, ${full} wide`, at: null }
    session.addEventListener('end', onEnd)
    session.requestAnimationFrame(function step(now, f) {
      session.requestAnimationFrame(step); const pose = f.getViewerPose(room), view = pose?.views[0]; if (view && gl.sharp) view.requestViewportScale?.(Math.min(1, gl.sharp / 2)); const port = view ? layer.getViewport(view) : last?.port
      gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); 
      if (!view) { if (!last) return onFrame({ now, ok: false }); gl.viewport(port.x, port.y, port.width, port.height); const m = steady.take(gyro.turn(last.raw), now, false); return onFrame({ now, xr: f, ok: false, camera: m, view: turnedBack(m), proj: last.proj, eye: [m[12], m[13], m[14]], size: [port.width, port.height], anchors: { ...anchors }, depth: () => null, paper: () => null, print: () => null, picture: () => null, dots: () => steady.dots().at }) }
      gl.viewport(port.x, port.y, port.width, port.height); const ok = !pose.emulatedPosition, raw = view.transform.matrix; last = { raw: Float32Array.from(raw), proj: Float32Array.from(view.projectionMatrix), port: { x: port.x, y: port.y, width: port.width, height: port.height } }; gyro.hold(raw)
      if (ok) {
        for (const r of rays) { let h; try { h = f.getHitTestResults(r)[0]?.getPose(room)?.transform.matrix } catch {} if (h) steady.touch(h[12], h[13], h[14], Math.abs(h[5]) > .9, now) }
        if (now - planesAt > (fewer ? 1000 : 500)) { planesAt = now; for (const q of f.detectedPlanes || []) { const at = q.polygon.length && f.getPose(q.planeSpace, room)?.transform.matrix; if (at) steady.plane(at, q.polygon, raw, now) } steady.level(raw[13], now) }
        if (steady.settled && steady.sure && !fewer) { fewer = true; for (const r of rays.splice(0, rays.length).filter((r, i) => i % 3 ? (r.cancel?.(), false) : true)) rays.push(r) }
      }
      const m = steady.take(raw, now, ok), back = turnedBack(m), p = view.projectionMatrix, home = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.viewport(port.x, port.y, port.width, port.height) }
      onFrame({ now, xr: f, ok, camera: m, view: back, proj: p, eye: [m[12], m[13], m[14]], size: [port.width, port.height], anchors: { ...anchors }, depth: () => null,
        paper: () => view.camera ? camera.getCameraImage(view.camera) : null, dots: () => steady.dots().at,
        print: guests => { const c = view.camera; if (!c) return null; const out = print.take(camera.getCameraImage(c), port.width, port.height, guests); home(); return out },
        picture: () => { const c = view.camera; if (!c) return null; const w = 480, h = Math.round(w * c.height / c.width / 2) * 2, rgba = look.read(camera.getCameraImage(c), w, h); home()
          return { ...steady.dots(), firm: true, size: 1, leaps: steady.leaps, lifts: steady.lifts, ground: steady.settled ? 0 : null, rgba, w, h, k: lens(p, w, h), depth: null, planes: [{ center: [m[12], 0, m[14]], normal: [0, 1, 0], halfX: 3, halfZ: 3, label: 'FLOOR' }], anchors: { ...anchors } } } })
    })
    return { hasDepth: false, end: () => session.end(), anchor: (_, e) => { steady.settle(); anchors[e.id] = new XRRigidTransform({ x: e.at[0], y: e.at[1], z: e.at[2] }, { x: e.turn[0], y: e.turn[1], z: e.turn[2], w: e.turn[3] }).matrix }, drop: id => { delete anchors[id] } }
  } catch (e) { await session.end().catch(() => {}); throw e }
}
const WIDE = 900
const turnedBack = m => { const r = new Float32Array(16); for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) r[j * 4 + i] = m[i * 4 + j]; r[12 + i] = -(m[i * 4] * m[12] + m[i * 4 + 1] * m[13] + m[i * 4 + 2] * m[14]) } r[15] = 1; return r }

class Gyro {
  constructor() { addEventListener('deviceorientation', ({ alpha, beta, gamma }) => { if (alpha == null || beta == null || gamma == null) return; const [a, b, g] = [alpha, beta, gamma].map(v => v * Math.PI / 180), A = Math.sin(a), B = Math.sin(b), G = Math.sin(g), ca = Math.cos(a), cb = Math.cos(b), cg = Math.cos(g)
    this.now = [ca * cg - A * B * G, cg * A + ca * B * G, -cb * G, -cb * A, ca * cb, B, ca * G + cg * A * B, A * G - ca * cg * B, cb * cg] }) }
  hold(raw) { this.then = this.now }
  turn(raw) {
    const a = this.then, b = this.now; if (!a || !b || a === b) return raw; const r = Float32Array.from(raw)
    for (let c = 0; c < 3; c++) { const s = [0, 1, 2].map(k => a[k * 3] * b[c * 3] + a[k * 3 + 1] * b[c * 3 + 1] + a[k * 3 + 2] * b[c * 3 + 2]); for (let i = 0; i < 3; i++) r[c * 4 + i] = raw[i] * s[0] + raw[4 + i] * s[1] + raw[8 + i] * s[2] }
    return r
  }
}

/**
 * The part that Footing.kt plays on the iPhone, for a phone that knows its metres and its way. Its own height 0 is wherever it was switched on, so what has to be found is the floor;
 * in the game's reckoning the floor always lies at 0. Until it has been found the phone is held as high as people hold one.
 */
export class Firm {
  size = 1; leaps = 0; lifts = 0; ground = 0; settled = false; sure = false; torn = false
  #cells = new Map(); #turn = 0; #shift = null; #last = null; #raw = null; #low = null; #next = null; #nextAt = 0; #planes = -1e9
  get fits() { return true } get lift() { return this.#shift?.[1] || 0 }
  settle() { this.settled = true } stretch() {} floor() {}
  #spin(x, z) { const c = Math.cos(this.#turn), s = Math.sin(this.#turn); return [x * c + z * s, z * c - x * s] }
  touch(x, y, z, flat, now) {
    if (![x, y, z].every(Number.isFinite)) return; this.seen = now; const k = [x, y, z].map(v => Math.round(v / .125)).join(); const old = this.#cells.get(k)
    if (old) { old.y += (y - old.y) * .3; old.flat = flat; old.at = now; old.n++ } else this.#cells.set(k, { id: this.count = (this.count || 0) + 1, x, y, z, flat, at: now, n: 1 })
    if (this.#cells.size > 1500) for (const q of [...this.#cells].sort((a, b) => a[1].at - b[1].at).slice(0, 300)) this.#cells.delete(q[0])
  }
  plane(at, polygon, eye, now) {
    if (Math.abs(at[5]) > .9) this.#planes = now
    const xs = polygon.map(v => v.x), zs = polygon.map(v => v.z), inside = (x, z) => { let odd = false; for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) { const a = polygon[i], b = polygon[j]; if (a.z > z !== b.z > z && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) odd = !odd } return odd }
    let many = 0; for (let x = Math.min(...xs) + .1; x < Math.max(...xs); x += .25) for (let z = Math.min(...zs) + .1; z < Math.max(...zs) && many < 300; z += .25) { if (!inside(x, z)) continue; const p = [0, 1, 2].map(i => at[12 + i] + at[i] * x + at[8 + i] * z); if (Math.hypot(p[0] - eye[12], p[2] - eye[14]) > 4) continue; many++; this.touch(...p, Math.abs(at[5]) > .9, now) }
  }
  level(eye, now) {
    for (const [k, c] of this.#cells) if (now - c.at > 30000) this.#cells.delete(k)
    const till = now - this.#planes < 1500 ? 3000 : 12000, l = [], bins = new Map()
    for (const c of this.#cells.values()) if (c.flat && now - c.at < till && eye - c.y > .8 && eye - c.y < 2.1) { l.push(c); const b = Math.round(c.y / .02), q = Math.round(c.x / .25) * 4096 + Math.round(c.z / .25); for (let i = b - 2; i <= b + 2; i++) { let s = bins.get(i); if (!s) bins.set(i, s = new Set()); s.add(q) } }
    let top = 0; for (const s of bins.values()) top = Math.max(top, s.size); if (top < 4) return
    const n = b => bins.get(b)?.size || 0; let best = null; for (const [b, s] of bins) if (s.size >= 4 && s.size >= top * .5 && (best === null || b < best)) best = b; while (n(best + 1) > n(best)) best++
    const near = l.filter(c => Math.abs(c.y - best * .02) < .05).map(c => c.y).sort((a, b) => a - b), y = near[near.length >> 1], many = n(best), high = eye - y; if (y === undefined) return
    if (this.#low !== null && Math.abs(y - this.#low) < .03) { this.#next = null; return }
    if (this.#low !== null || high < 1.15 || high > 1.75 || many < 6) { if (this.#next === null || Math.abs(this.#next - y) > .04) { this.#next = y; this.#nextAt = now; return } if (now - this.#nextAt < (this.#low === null ? high < 1.15 ? 6000 : 1200 : this.settled ? 3000 : 1200)) return }
    this.#low = y; this.#next = null; this.sure = true; if (this.#shift) { const by = -y - this.#shift[1]; this.#shift[1] = -y; if (this.#last) this.#last[13] += by; this.lifts++ }
  }
  take(r, now, ok) {
    this.#raw = r; const [x, z] = this.#spin(r[12], r[14]); this.#shift ||= [0, this.#low === null ? 1.4 - r[13] : -this.#low, 0]
    if (this.torn && ok && this.#last) { this.torn = false; const l = this.#last, by = Math.atan2(l[8], l[10]) - Math.atan2(r[8], r[10]); this.#cells.clear(); this.#low = null; this.#next = null; this.#put(r, [l[12], l[13], l[14]], by); this.leaps++ }
    const o = Float32Array.from(r); for (const i of [0, 4, 8]) [o[i], o[i + 2]] = this.#spin(r[i], r[i + 2]); const [a, b] = this.#spin(r[12], r[14]), p = !ok && this.#last ? [this.#last[12], this.#last[13], this.#last[14]] : [a + this.#shift[0], r[13] + this.#shift[1], b + this.#shift[2]]
    o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; return Float32Array.from(this.#last = o)
  }
  #put(r, at, turn) { this.#turn = turn; const [x, z] = this.#spin(r[12], r[14]); this.#shift = [at[0] - x, at[1] - r[13], at[2] - z] }
  gather(c, soft) { if (!this.#raw || !this.#last) return; const r = this.#raw; this.#put(r, [c[12], this.sure ? r[13] + this.#shift[1] : c[13], c[14]], Math.atan2(c[8], c[10]) - Math.atan2(r[8], r[10])); this.#last = Float32Array.from(c); if (!soft) this.leaps++ }
  dots() {
    const l = this.sure && this.#last ? [...this.#cells.values()].filter(c => c.n > 1 && this.seen - c.at < 2500 && Math.hypot(c.x - this.#raw[12], c.z - this.#raw[14]) < 4.8) : [], ids = new Int32Array(l.length), at = new Float32Array(l.length * 3)
    l.forEach((c, i) => { const [x, z] = this.#spin(c.x, c.z), y = c.y + this.#shift[1]; ids[i] = c.id; at[i * 3] = x + this.#shift[0]; at[i * 3 + 1] = Math.abs(y) < .07 ? 0 : y; at[i * 3 + 2] = z + this.#shift[2] }); return { ids, at }
  }
}

export const lens = (p, w, h) => [p[0] * w / 2, p[5] * h / 2, (1 - p[8]) * w / 2, (1 + p[9]) * h / 2]

function depth(f, view) {
  let d; try { d = f.getDepthInformation?.(view) } catch { return null } if (!d?.data) return null
  const w = 90, h = 160, raw = new Uint16Array(d.data), t = d.normDepthBufferFromNormView.matrix, metres = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x + .5) / w, v = (y + .5) / h, a = Math.floor((t[0] * u + t[4] * v + t[12]) * d.width), b = Math.floor((t[1] * u + t[5] * v + t[13]) * d.height); if (a >= 0 && b >= 0 && a < d.width && b < d.height) metres[y * w + x] = raw[b * d.width + a] * d.rawValueToMeters }
  return { w, h, metres, k: lens(d.projectionMatrix || view.projectionMatrix, w, h) }
}
const ROOM = `#version 300 es
precision highp float; uniform sampler2D c; in vec2 t; out vec4 o; void main(){ o=vec4(texture(c,vec2(t.x,1.-t.y)).rgb,1.); }`
class Print {
  constructor(gl) { this.gl = gl }
  take(room, w, h, guests) {
    const gl = this.gl; if (!this.p) { this.p = gl.createProgram(); this.vao = gl.createVertexArray(); for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, ROOM]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(this.p, s) } gl.linkProgram(this.p) }
    const many = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), wet = gl.createFramebuffer(), dry = gl.createFramebuffer(), ink = gl.createRenderbuffer(), deep = gl.createRenderbuffer(), flat = gl.createRenderbuffer()
    gl.bindRenderbuffer(gl.RENDERBUFFER, ink); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, deep); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.DEPTH_COMPONENT24, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, flat); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, dry); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, flat); gl.bindFramebuffer(gl.FRAMEBUFFER, wet); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, ink); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, deep)
    gl.viewport(0, 0, w, h); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(this.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, room); gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null)
    guests(); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, wet); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dry); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, dry)
    const all = new Uint8ClampedArray(w * h * 4), row = w * 4, one = new Uint8ClampedArray(row); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, all); for (const x of [wet, dry]) gl.deleteFramebuffer(x); for (const x of [ink, deep, flat]) gl.deleteRenderbuffer(x)
    for (let a = 0, b = h - 1; a < b; a++, b--) { one.set(all.subarray(a * row, a * row + row)); all.copyWithin(a * row, b * row, b * row + row); all.set(one, b * row) } for (let i = 3; i < all.length; i += 4) all[i] = 255
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(all, w, h), 0, 0); return c
  }
}
const SH = [.282095, -.325735, .325735, -.325735, .273137, -.273137, .078848, -.273137, .136569]
function light(e) { if (!e) return undefined; const i = e.primaryLightIntensity, d = e.primaryLightDirection; return { dir: [d.x, d.y, d.z], sun: [i.x, i.y, i.z], sh: Float32Array.from(e.sphericalHarmonicsCoefficients, (v, k) => v * SH[k / 3 | 0]) } }

const VS = `#version 300 es
out vec2 t; void main(){ vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)); t=vec2(q.x,1.-q.y); gl_Position=vec4(q*2.-1.,0.,1.); }`
const FS = `#version 300 es
precision highp float; uniform sampler2D c; uniform vec2 d; in vec2 t; out vec4 o;
void main(){ o=vec4((texture(c,t-d).rgb+texture(c,t+d).rgb+texture(c,t+vec2(d.x,-d.y)).rgb+texture(c,t+vec2(-d.x,d.y)).rgb)*.25,1.); }`
export class Lens {
  constructor(gl) {
    this.gl = gl; this.p = gl.createProgram(); this.frame = gl.createFramebuffer(); this.small = gl.createTexture(); this.vao = gl.createVertexArray()
    for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(this.p, s) }
    gl.linkProgram(this.p); this.d = gl.getUniformLocation(this.p, 'd')
  }
  read(picture, w, h) {
    const gl = this.gl; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.small); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.small, 0) }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(this.p); gl.uniform2f(this.d, .25 / w, .25 / h)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, picture); gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null)
    const out = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, out); return out
  }
}
