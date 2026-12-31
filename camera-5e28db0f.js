const NAME = 'twelve-minutes-pictures', MOST = 400, $ = id => document.getElementById(id)
const EVE = +new Date(2026, 11, 31, 15); export const counts = at => at >= EVE || Date.now() < EVE
let shelf = null; const open = () => shelf ||= new Promise((ok, no) => { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('pictures', { keyPath: 'at' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
const ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })

export class Camera {
  constructor({ pose, click, told, over }) {
    this.all = []; this.list = []; this.since = Infinity; this.due = 0; this.pose = pose; this.click = click; this.told = told; this.over = over
    $('shot').onclick = () => { if (this.due) return; this.due = performance.now() + 420; pose() }
    $('pictures').onclick = () => this.show(this.tonight); $('shots').onclick = () => this.show(this.all)
    $('shut').onclick = () => this.hide(); $('save').onclick = () => this.send([this.shown]); $('every').onclick = () => this.send(this.list); $('keep').onclick = () => this.keep()
    $('film').addEventListener('scroll', () => this.count(), { passive: true }); this.old().catch(() => {})
  }
  async old() {
    const had = await ask((await open()).transaction('pictures').objectStore('pictures').getAll())
    for (const p of had) if (counts(p.at) && !this.all.some(q => q.at === p.at)) this.all.push(p); this.all.sort((a, b) => a.at - b.at); this.thumb()
  }
  begin(since) { this.since = Date.now() < EVE ? since : EVE; this.told?.('had', this.tonight.length); this.thumb() }
  get tonight() { return this.all.filter(p => p.at >= this.since) }
  tip() { if (this.tonight.length) return; $('tip').hidden = false; setTimeout(() => $('tip').hidden = true, 7000) }
  get now() { return this.due > 0 && performance.now() >= this.due }
  take(under, over) {
    this.due = 0; $('tip').hidden = true; const of = under || over, w = of.width, h = of.height, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h
    if (under) g.drawImage(under, 0, 0, w, h); g.drawImage(over, 0, 0, w, h); this.sign(g, w, h); this.click?.(); this.flash()
    const at = Date.now(); c.toBlob(b => { c.width = c.height = 1; if (!b) return this.told?.('failed', w); const p = { at, blob: b }; this.all.push(p); this.told?.('taken', { kb: b.size >> 10, w, h, many: this.tonight.length }); this.thumb(); this.put(p).catch(e => this.told?.('not kept', String(e))) }, 'image/jpeg', .92)
  }
  sign(g, w, h) {
    const u = Math.min(w, h) / 100, d = new Date(), date = [d.getDate(), d.getMonth() + 1].map(x => String(x).padStart(2, '0')).join('.') + '.' + d.getFullYear(), s = g.createLinearGradient(0, h - 17 * u, 0, h); s.addColorStop(0, '#07131d00'); s.addColorStop(1, '#07131db0')
    g.fillStyle = s; g.fillRect(0, h - 17 * u, w, 17 * u); g.textBaseline = 'alphabetic'; g.fillStyle = '#ffcf6b'; g.font = `${5.7 * u}px Title, Georgia, serif`; g.textAlign = 'left'; g.fillText('Ёлки-палки, царь!', 4 * u, h - 4.2 * u); g.fillStyle = '#ffe2b0'; g.font = `${3.6 * u}px Georgia, serif`; g.textAlign = 'right'; g.fillText(date, w - 4 * u, h - 4.4 * u)
  }
  async put(p) { const box = (await open()).transaction('pictures', 'readwrite').objectStore('pictures'); box.put(p); while (this.all.length > MOST) box.delete(this.all.shift().at) }
  flash() { const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on') }
  thumb() {
    $('shots').hidden = !this.all.length; $('shots').textContent = `Снимки (${this.all.length})`; const l = this.tonight; if (!l.length) return; $('pictures').hidden = false; $('pictures').textContent = `Посмотреть снимки (${l.length})`; $('keep').hidden = false; const a = this.sent || 0, b = Math.min(l.length, a + (this.part || l.length)); $('keep').textContent = l.length < 2 ? 'Сохранить снимок' : b - a < l.length ? `Сохранить снимки ${a + 1}–${b} из ${l.length}` : `Сохранить все снимки (${l.length})`
  }

  show(list, i = 0) {
    if (!list.length) return; this.list = [...list]; this.urls = this.list.map(p => URL.createObjectURL(p.blob)); this.over?.(true); $('film').replaceChildren(...this.urls.map(u => { const e = document.createElement('img'); e.src = u; e.alt = ''; return e })); $('album').hidden = false; $('every').hidden = this.list.length < 2
    const f = $('film'); f.scrollLeft = i * f.clientWidth; this.count()
  }
  hide() { this.over?.(false); $('album').hidden = true; $('film').replaceChildren(); this.urls?.forEach(u => URL.revokeObjectURL(u)); this.urls = null }
  get shown() { const f = $('film'); return this.list[Math.min(this.list.length - 1, Math.max(0, Math.round(f.scrollLeft / Math.max(1, f.clientWidth))))] }
  count() { const n = this.list.indexOf(this.shown) + 1; $('count').textContent = this.list.length > 1 ? `${n} из ${this.list.length}` : '' }
  files(list) { return list.filter(Boolean).map(p => new File([p.blob], `tsar-${new Date(p.at - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 19).replace(/[^0-9]/g, '')}.jpg`, { type: 'image/jpeg' })) }
  download(list) { for (const f of this.files(list)) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000) } this.told?.('downloaded', list.length) }
  async keep() {
    if (this.busy) return; this.busy = true; const all = this.tonight, from = this.sent || 0, some = all.slice(from, from + (this.part || all.length))
    try { const done = await this.send(some); if (done === false) { if (some.length < 2) this.download(some); else { this.part = Math.ceil(some.length / 2); this.sent = from } } else if (this.part && done !== null) this.sent = from + some.length < all.length ? from + some.length : 0 } finally { this.busy = false; this.thumb() }
  }
  async send(list) {
    const files = this.files(list); if (!files.length) return
    try { await this.leave?.() } catch {} this.leave = null
    if (navigator.canShare?.({ files })) return navigator.share({ files }).then(() => { this.told?.('sent', files.length); return true }, e => { if (e.name === 'AbortError') return null; this.told?.('not sent', String(e)); return false })
    this.download(list)
  }
}
