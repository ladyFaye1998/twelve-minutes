const NAME = 'twelve-minutes-log', KEEP = 3, MOST = 6e6
let id = 0, lines = [], size = 0, last = {}, shelf = null
const open = () => shelf ||= new Promise((ok, no) => { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('parts', { autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
const done = t => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error) })
const all = db => new Promise((ok, no) => { const r = db.transaction('parts').objectStore('parts').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
const short = x => typeof x === 'number' ? Math.round(x * 1000) / 1000 : x
export function note(kind, data) {
  if (!id || size > MOST) return; const s = JSON.stringify(data, (k, v) => ArrayBuffer.isView(v) ? Array.from(v, short) : short(v)); if (last[kind] === s) return
  last[kind] = s; const l = `[${Math.round(performance.now())},"${kind}",${s}]`; lines.push(l); size += l.length
}
export async function begin(about) {
  id = Date.now(); size = 0; last = {}; lines = []; note('game', { id, about, agent: navigator.userAgent, screen: [innerWidth, innerHeight, devicePixelRatio] }); setInterval(flush, 4000); document.addEventListener('visibilitychange', () => { if (document.hidden) flush() })
  addEventListener('error', e => note('error', String(e.message).slice(0, 200))); addEventListener('unhandledrejection', e => note('error', String(e.reason).slice(0, 200)))
  try { const db = await open(), games = [...new Set((await all(db)).map(p => p.id))].sort((a, b) => b - a); if (games.length >= KEEP) { const old = new Set(games.slice(KEEP - 1)), t = db.transaction('parts', 'readwrite'), r = t.objectStore('parts').openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return; if (old.has(c.value.id)) c.delete(); c.continue() }; await done(t) } } catch {}
}
export async function flush() { if (!lines.length) return; const text = lines.join('\n') + '\n'; lines = []; try { const t = (await open()).transaction('parts', 'readwrite'); t.objectStore('parts').add({ id, text }); await done(t) } catch {} }
export async function file() {
  try { await flush(); const parts = await all(await open()); if (!parts.length) return null; const text = parts.sort((a, b) => a.id - b.id).map(p => p.text).join('')
    const packed = typeof CompressionStream === 'undefined' ? null : await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob()
    return new File([packed || text], `zhurnal-${new Date().toISOString().slice(0, 16).replace(/[^0-9]/g, '')}.${packed ? 'json.gz' : 'json.txt'}`, { type: packed ? 'application/gzip' : 'text/plain' }) } catch { return null }
}
export async function send(f) {
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {})
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
