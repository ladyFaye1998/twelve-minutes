import * as ort from './ort/ort.wasm.min.mjs'
import { W, H, shares } from './walls-98bccdbe.js'
ort.env.wasm.wasmPaths = new URL('./ort/', import.meta.url).href; ort.env.wasm.numThreads = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 2))
const Memory = WebAssembly.Memory; let memory = null
WebAssembly.Memory = function (d) { if (!d.shared || !(d.maximum > 8192)) return new Memory(d); for (const maximum of [8192, 5120, 3072]) try { return memory = new Memory({ ...d, maximum }) } catch (e) { if (maximum === 3072) throw e } }
WebAssembly.Memory.prototype = Memory.prototype
let net, ground, sights, wall, flag, input, output, look, seen, grey, dots, view, said
const get = async u => { for (let go = 0; ; go++) try { const r = await fetch(new URL(u, import.meta.url)); if (!r.ok) throw new Error(u + ' ' + r.status); return new Uint8Array(await r.arrayBuffer()) } catch (e) { if (go > 4) throw e; await new Promise(k => setTimeout(k, 1000 * 2 ** go)) } }
const open = async () => ort.InferenceSession.create(await get('vision/net.onnx'), { executionProviders: ['wasm'], externalData: [{ path: 'net.bin', data: await get('vision/net.bin') }] })
const floor = async () => { const b = await get('vision/floor-62e8cb45.onnx'); line = line.then(async () => { ground = await ort.InferenceSession.create(b, { executionProviders: ['wasm'] }) }).catch(() => {}) }
const places = async () => { const b = await get('vision/place-2813d693.onnx'); line = line.then(async () => { sights = await ort.InferenceSession.create(b, { executionProviders: ['wasm'] }) }).catch(() => {}) }
const walls = async () => { const b = await get('vision/wall-834d6cae.onnx'); line = line.then(async () => { wall = await ort.InferenceSession.create(b, { executionProviders: ['wasm'] }) }).catch(blind) }, blind = e => postMessage({ blind: String(e) })
const took = {}; let told = 0
const timed = (name, since) => { const d = performance.now() - since; took[name] = took[name] ? took[name] * .8 + d * .2 : d; if (performance.now() - told > 10000) { told = performance.now(); postMessage({ took: { ...took, memory: memory ? memory.buffer.byteLength / 1048576 : null } }) } }
const answer = async data => {
  if (data.open) { ({ flag, input, output, look, seen, grey, dots, view, said } = data.open); try { net = await open(); postMessage({ ready: true }); floor().catch(() => {}).then(places).catch(() => {}).then(walls).catch(blind) } catch (e) { postMessage({ ready: false, why: String(e) }) } return }
  let ok = data.turn; const since = performance.now()
  try {
    if (data.floor) seen.set((await ground.run({ [ground.inputNames[0]]: new ort.Tensor('float32', look.slice(), [1, 4, 320, 160]) }))[ground.outputNames[0]].data)
    else if (data.place) dots.set((await sights.run({ grey: new ort.Tensor('float32', grey.slice(), [1, 1, 704, 320]) })).seen.data)
    else if (data.wall) { const r = await wall.run({ [wall.inputNames[0]]: new ort.Tensor('float32', view.slice(), [1, 3, H, W]) }); said.set(shares(r[wall.outputNames[0]].data)) }
    else { const r = await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', input.slice(), [1, 3, 224, 224]) }); output.set((r.image_embeds || r[net.outputNames[0]]).data) }
  } catch { ok = -ok }
  Atomics.store(flag, 0, ok); Atomics.notify(flag, 0); if (ok > 0) timed(data.floor ? 'floor' : data.place ? 'place' : data.wall ? 'wall' : 'net', since)
}
let line = Promise.resolve(); onmessage = ({ data }) => { line = line.then(() => answer(data)) }
