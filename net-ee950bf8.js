import * as ort from './ort/ort.wasm.min.mjs'
ort.env.wasm.wasmPaths = new URL('./ort/', import.meta.url).href; ort.env.wasm.numThreads = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 2))
const Memory = WebAssembly.Memory
WebAssembly.Memory = function (d) { if (!d.shared || !(d.maximum > 8192)) return new Memory(d); for (const maximum of [8192, 5120, 3072]) try { return new Memory({ ...d, maximum }) } catch (e) { if (maximum === 3072) throw e } }
WebAssembly.Memory.prototype = Memory.prototype
let net, ground, flag, input, output, look, seen
const get = async u => { for (let go = 0; ; go++) try { const r = await fetch(new URL(u, import.meta.url)); if (!r.ok) throw new Error(u + ' ' + r.status); return new Uint8Array(await r.arrayBuffer()) } catch (e) { if (go > 4) throw e; await new Promise(k => setTimeout(k, 1000 * 2 ** go)) } }
const open = async () => ort.InferenceSession.create(await get('vision/net.onnx'), { executionProviders: ['wasm'], externalData: [{ path: 'net.bin', data: await get('vision/net.bin') }] })
const floor = async () => { const b = await get('vision/floor-62e8cb45.onnx'); line = line.then(async () => { ground = await ort.InferenceSession.create(b, { executionProviders: ['wasm'] }) }).catch(() => {}) }
const answer = async data => {
  if (data.open) { ({ flag, input, output, look, seen } = data.open); try { net = await open(); postMessage({ ready: true }); floor().catch(() => {}) } catch (e) { postMessage({ ready: false, why: String(e) }) } return }
  let ok = data.turn
  try {
    if (data.floor) seen.set((await ground.run({ [ground.inputNames[0]]: new ort.Tensor('float32', look.slice(), [1, 4, 320, 160]) }))[ground.outputNames[0]].data)
    else { const r = await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', input.slice(), [1, 3, 224, 224]) }); output.set((r.image_embeds || r[net.outputNames[0]]).data) }
  } catch { ok = -ok }
  Atomics.store(flag, 0, ok); Atomics.notify(flag, 0)
}
let line = Promise.resolve(); onmessage = ({ data }) => { line = line.then(() => answer(data)) }
