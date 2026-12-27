import * as ort from './ort/ort.wasm.min.mjs'
ort.env.wasm.wasmPaths = new URL('./ort/', import.meta.url).href; ort.env.wasm.numThreads = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 2))
let net, flag, input, output
onmessage = async ({ data }) => {
  if (data.open) { ({ flag, input, output } = data.open); try { net = await ort.InferenceSession.create(data.open.model, { executionProviders: ['wasm'] }); postMessage({ ready: true }) } catch (e) { postMessage({ ready: false, why: String(e) }) } return }
  let ok = 1
  try { const r = await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', input.slice(), [1, 3, 224, 224]) }); output.set((r.image_embeds || r[net.outputNames[0]]).data) } catch { ok = 2 }
  Atomics.store(flag, 0, ok); Atomics.notify(flag, 0)
}
