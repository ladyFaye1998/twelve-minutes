const KEEP = 'game-1', FIXED = /\/(locked\/(?!index\.bin)|vision\/|ort\/|xr\/|core\/lib-)|-[0-9a-f]{8}\.\w+$/          // these never change under the same name
addEventListener('install', () => skipWaiting()); addEventListener('activate', e => e.waitUntil(clients.claim()))
const dress = r => { if (!r || r.status === 0) return r; const h = new Headers(r.headers); h.set('cross-origin-opener-policy', 'same-origin'); h.set('cross-origin-embedder-policy', 'require-corp'); h.set('cross-origin-resource-policy', 'same-origin'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }) }
const ask = async r => { for (let go = 0; ; go++) try { return await fetch(r) } catch (e) { if (go > 2) throw e; await new Promise(k => setTimeout(k, 500 * 2 ** go)) } }
const going = new Map()
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return
  e.respondWith((async () => {
    const box = await caches.open(KEEP), key = u.origin + u.pathname, had = await box.match(key); if (had && FIXED.test(u.pathname)) return dress(had)
    if (going.has(key)) { await going.get(key); const now = await box.match(key); if (now) return dress(now) }
    let kept; if (FIXED.test(u.pathname)) going.set(key, new Promise(k => kept = () => { going.delete(key); k() }))
    const fresh = ask(new Request(e.request.mode === 'navigate' ? u.origin + u.pathname + u.search : e.request, { cache: 'no-cache' })).then(r => { if (r.ok && r.status === 200) e.waitUntil(box.put(key, r.clone()).catch(() => {}).then(() => kept?.())); else kept?.(); return r }, e => { kept?.(); throw e })
    if (!had) return dress(await fresh); return dress(await Promise.race([fresh.then(r => r.ok ? r : null), new Promise(k => setTimeout(() => k(null), 4000))]).catch(() => null) || had)
  })())
})
addEventListener('message', e => { if (e.data?.keep) e.waitUntil(caches.open(KEEP).then(async b => { const now = new Set(e.data.keep); for (const r of await b.keys()) if (/\/vision\/vision\.onnx$/.test(r.url) || /\/locked\/(?!index)/.test(r.url) && !now.has(new URL(r.url).pathname.split('/').pop())) await b.delete(r) })) })
