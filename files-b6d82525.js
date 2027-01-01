const code = new URLSearchParams(location.hash.slice(1)).get('k') || 'SY52i14Hsbs7kjfAHpR_hQ', bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
let index = null, secret = null
export const open = (async () => {
  let r; for (let go = 0; ; go++) { r = await fetch('locked/index-8268faa5.bin').catch(() => null); if (r || go > 4) break; await new Promise(k => setTimeout(k, 500 * 2 ** go)) }
  if (!r?.ok || /html/.test(r.headers.get('content-type') || '')) return true
  try { secret = await crypto.subtle.importKey('raw', bytes(code), 'AES-GCM', false, ['decrypt']); index = JSON.parse(new TextDecoder().decode(await unlock(await r.arrayBuffer()))); return true } catch { index = {}; return false }
})()
const unlock = b => crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(b, 0, 12) }, secret, new Uint8Array(b, 12))
const got = new Map()
export function load(name) {
  if (!got.has(name)) got.set(name, (async () => {
    await open; const at = index ? index[name] && 'locked/' + index[name] : name; if (!at) throw new Error(name + ' is missing')
    for (let go = 0; ; go++) try { const r = await fetch(at); if (!r.ok) throw new Error(name + ' ' + r.status); const b = await r.arrayBuffer(); return new Int8Array(index ? await unlock(b) : b) } catch (e) { if (go > 3) { got.delete(name); throw e } await new Promise(k => setTimeout(k, 600 * 2 ** go)) }
  })())
  return got.get(name)
}
export const once = async name => { try { return await load(name) } finally { got.delete(name) } }
export const text = async name => new TextDecoder().decode(await load(name))
export async function program(name) {
  const here = new URL(name, import.meta.url), t = (await text(name)).replace(/(from\s*|import\s*)'(\.[^']+)'/g, (_, a, at) => `${a}'${new URL(at, here)}'`)
  return import(URL.createObjectURL(new Blob([t], { type: 'text/javascript' })))
}
export const has = async name => { await open; return index ? name in index : fetch(name, { method: 'HEAD' }).then(r => r.ok, () => false) }
export async function fetchAll(told, first = [], wanted = () => true, rank = () => 0, early = () => {}) {
  await open; if (!index || !navigator.serviceWorker?.controller) return false
  const all = [...first, ...Object.entries(index).filter(([n]) => wanted(n)).sort(([a], [b]) => rank(a) - rank(b)).map(([, at]) => 'locked/' + at)], sizes = new Map(); let done = 0, come = 0; navigator.serviceWorker.controller.postMessage({ keep: Object.values(index) })
  const one = async at => { const r = await fetch(at); if (!r.ok) throw 0; const q = r.body.getReader(), mine = first.includes(at); if (mine) sizes.set(at, +r.headers.get('content-length') || 0); for (;;) { const x = await q.read(); if (x.done) break; if (mine) { come += x.value.length; early(come / Math.max(come, [...sizes.values()].reduce((a, b) => a + b, 0))) } } told(++done / all.length) }
  const line = all.slice(), tries = new Map()
  await Promise.all([0, 1, 2].map(async () => { while (line.length) { const at = line.shift(); try { await one(at) } catch { const n = (tries.get(at) || 0) + 1; tries.set(at, n); await new Promise(k => setTimeout(k, 1000 * 2 ** Math.min(n, 5))); line.push(at) } } })); return true
}
export const names = async () => { await open; return index && Object.keys(index) }
