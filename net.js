import * as ort from './ort/ort.wasm.min.mjs'
ort.env.wasm.wasmPaths = new URL('./ort/', import.meta.url).href; ort.env.wasm.numThreads = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 2))
const Memory = WebAssembly.Memory
WebAssembly.Memory = function (d) { if (!d.shared || !(d.maximum > 8192)) return new Memory(d); for (const maximum of [8192, 5120, 3072]) try { return new Memory({ ...d, maximum }) } catch (e) { if (maximum === 3072) throw e } }
WebAssembly.Memory.prototype = Memory.prototype
let net, flag, input, output
const get = async u => { const r = await fetch(new URL(u, import.meta.url)); if (!r.ok) throw new Error(u + ' ' + r.status); return new Uint8Array(await r.arrayBuffer()) }
const open = async () => ort.InferenceSession.create(await get('vision/net.onnx'), { executionProviders: ['wasm'], externalData: [{ path: 'net.bin', data: await get('vision/net.bin') }] })
onmessage = async ({ data }) => {
  if (data.open) { ({ flag, input, output } = data.open); try { net = await open(); postMessage({ ready: true }) } catch (e) { postMessage({ ready: false, why: String(e) }) } return }
  let ok = 1
  try { const r = await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', input.slice(), [1, 3, 224, 224]) }); output.set((r.image_embeds || r[net.outputNames[0]]).data) } catch { ok = 2 }
  Atomics.store(flag, 0, ok); Atomics.notify(flag, 0)
}
