const early = []; onmessage = e => early.push(e)          // what is sent while the program is still being fetched
const { WebEyes } = await import('./core/core.mjs')
let eyes, net, flag, input, output
const get = async (u, how) => { const r = await fetch(new URL(u, import.meta.url)); if (!r.ok) throw new Error(u + ' ' + r.status); return r[how]() }
function embed(pixels) { input.set(pixels); Atomics.store(flag, 0, 0); net.postMessage({}); if (Atomics.wait(flag, 0, 0, 8000) === 'timed-out') return null; return Atomics.load(flag, 0) === 1 ? output.slice() : null }
const answer = async ({ data }) => {
  if (data.open) {
    try {
      const [labels, vectors, model] = await Promise.all([get('vision/labels.txt', 'text'), get('vision/vocab.bin', 'arrayBuffer'), get('vision/vision.onnx', 'arrayBuffer')])
      flag = new Int32Array(new SharedArrayBuffer(4)); input = new Float32Array(new SharedArrayBuffer(3 * 224 * 224 * 4)); output = new Float32Array(new SharedArrayBuffer(vectors.byteLength / labels.trim().split('\n').length))
      net = new Worker(new URL('./net.js', import.meta.url), { type: 'module' })
      const r = await new Promise(ok => { net.onmessage = e => ok(e.data); net.onerror = e => ok({ ready: false, why: e.message }); net.postMessage({ open: { model, flag, input, output } }) })
      if (!r.ready) throw new Error(r.why)
      eyes = new WebEyes(labels, new Int8Array(vectors), embed); postMessage({ ready: true, knows: true })
    } catch (e) { eyes = new WebEyes(null, null, null); postMessage({ ready: true, knows: false, why: String(e) }) }
    return
  }
  const { rgba, ...f } = data, n = f.w * f.h, gray = new Int8Array(n), cw = f.w >> 1, ch = f.h >> 1, uv = new Int8Array(cw * ch * 2)
  for (let i = 0; i < n; i++) { const o = i * 4; gray[i] = .299 * rgba[o] + .587 * rgba[o + 1] + .114 * rgba[o + 2] + .5 }
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const o = (y * 2 * f.w + x * 2) * 4, r = rgba[o], g = rgba[o + 1], b = rgba[o + 2], q = (y * cw + x) * 2; uv[q] = Math.min(255, 128 - .168736 * r - .331264 * g + .5 * b); uv[q + 1] = Math.min(255, 128 + .5 * r - .418688 * g - .081312 * b) }
  try { postMessage({ news: eyes.process({ ...f, gray, cw, ch, uv }) }) } catch (e) { postMessage({ news: null, why: String(e && e.stack || e) }) }
}
onmessage = answer; for (const e of early) await answer(e)
