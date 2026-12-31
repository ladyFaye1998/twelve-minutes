const early = []; onmessage = e => early.push(e)          // what is sent while the program is still being fetched
const { WebEyes } = await import('./core/core-d362353d.mjs'), { W, H, Place, prepare, points } = await import('./place-882efd7f.js'), { W: WIDE, H: HIGH, upright, Walls } = await import('./walls-98bccdbe.js')
let eyes, net, flag, input, output, look, seen, grey, dots, view, said, turn = 0, good = false; const place = new Place(), walls = new Walls()
const get = async (u, how) => { for (let go = 0; ; go++) try { const r = await fetch(new URL(u, import.meta.url)); if (!r.ok) throw new Error(u + ' ' + r.status); return await r[how]() } catch (e) { if (go > 4) throw e; await new Promise(k => setTimeout(k, 1000 * 2 ** go)) } }
function wait(out) { const till = performance.now() + 8000; for (;;) { const was = Atomics.load(flag, 0); if (was === turn) return out.slice(); if (was === -turn) return null; const left = till - performance.now(); if (left <= 0 || Atomics.wait(flag, 0, was, left) === 'timed-out') return null } }
function embed(pixels) { input.set(pixels); net.postMessage({ turn: ++turn }); return wait(output) }
function floor(pixels) { look.set(pixels); net.postMessage({ turn: ++turn, floor: true }); return wait(seen) }
function sight(f) { prepare(f, grey); net.postMessage({ turn: ++turn, place: true }); return wait(dots) }
function wallish(f) { const lens = upright(f, view); net.postMessage({ turn: ++turn, wall: true }); const s = wait(said); return s && { lens, s } }
function about(f) {
  const out = { place: null, walls: null }, ready = !f.firm && place.ready(f), fit = f.ground != null && walls.ready(f)
  if (f.slid) { const { x, z, turn, now, fix } = f.slid; if (fix) place.mended(fix, now); else place.slid({ from: [0, 0], to: [x, z], turn }, now); walls.mended(f.slid, !!fix) }
  if (f.keep != null) { place.moved({ from: [0, 0], to: [0, 0], turn: 0 }, f.keep); walls.keep(f.keep) }
  if (!good || f.rest) return out
  if (ready) { const a = sight(f); if (a) { out.place = place.see(f, points(a, f)); out.sight = place.why; out.linked = place.linked; out.known = place.size.views } }
  if (f.wall && fit) { const w = wallish(f); if (w && walls.see(f, w.lens, w.s, f.ground)) { const all = walls.spots; out.walls = { leaps: f.leaps, spots: [...all.filter(s => !s.front && !s.stale).slice(0, 6), ...all.filter(s => s.front && !s.stale).slice(0, 4)], looks: walls.looks.length, stale: !!walls.old, kept: f.wall === true ? null : walls.refine(f.wall) } } }
  return out
}
const answer = async ({ data }) => {
  if (data.open) {
    try {
      const [labels, vectors] = await Promise.all([get('vision/labels-d1760e27.txt', 'text'), get('vision/vocab-6c251fbd.bin', 'arrayBuffer')])
      flag = new Int32Array(new SharedArrayBuffer(4)); input = new Float32Array(new SharedArrayBuffer(3 * 224 * 224 * 4)); output = new Float32Array(new SharedArrayBuffer(vectors.byteLength / labels.trim().split('\n').length)); look = new Float32Array(new SharedArrayBuffer(4 * 160 * 320 * 4)); seen = new Float32Array(new SharedArrayBuffer(40 * 80 * 4))
      grey = new Float32Array(new SharedArrayBuffer(W * H * 4)); dots = new Float32Array(new SharedArrayBuffer(2 * W * H * 4)); view = new Float32Array(new SharedArrayBuffer(3 * WIDE * HIGH * 4)); said = new Uint8Array(new SharedArrayBuffer(3 * (WIDE / 4) * (HIGH / 4)))
      net = new Worker(new URL('./net-0abec344.js', import.meta.url), { type: 'module' })
      const r = await new Promise(ok => { net.onmessage = e => ok(e.data); net.onerror = e => ok({ ready: false, why: e.message }); net.postMessage({ open: { flag, input, output, look, seen, grey, dots, view, said } }) })
      if (!r.ready) throw new Error(r.why); good = true; net.onmessage = e => { if (e.data.took || e.data.blind) postMessage(e.data) }
      eyes = new WebEyes(labels, new Int8Array(vectors), embed, floor); postMessage({ ready: true, knows: true })
    } catch (e) { eyes = new WebEyes(null, null, null, null); postMessage({ ready: true, knows: false, why: String(e) }) }
    return
  }
  const { rgba, ...f } = data, n = f.w * f.h, gray = new Int8Array(n), cw = f.w >> 1, ch = f.h >> 1, uv = new Int8Array(cw * ch * 2)
  for (let i = 0; i < n; i++) { const o = i * 4; gray[i] = .299 * rgba[o] + .587 * rgba[o + 1] + .114 * rgba[o + 2] + .5 }
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const o = (y * 2 * f.w + x * 2) * 4, r = rgba[o], g = rgba[o + 1], b = rgba[o + 2], q = (y * cw + x) * 2; uv[q] = Math.min(255, 128 - .168736 * r - .331264 * g + .5 * b); uv[q + 1] = Math.min(255, 128 + .5 * r - .418688 * g - .081312 * b) }
  let more = null, trouble; try { more = about(data) } catch (e) { trouble = 'about ' + String(e && e.stack || e) }
  try { postMessage({ news: eyes.process({ ...f, gray, cw, ch, uv }), about: more, trouble }) } catch (e) { postMessage({ news: null, about: more, trouble, why: String(e && e.stack || e) }) }
}
onmessage = answer; for (const e of early) await answer(e)
