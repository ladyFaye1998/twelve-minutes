import { Talk } from './live-ef254487.js'
const REST = 12000          // the line is closed after so long without a word: it is paid for by the minute, and nothing is forgotten
export class Chat {
  constructor(o) { Object.assign(this, o); this.talks = new Map(); this.log = []; this.who = null; this.near = null; this.since = 0; this.guests = []; this.minutes ??= 30; this.tries ??= 6; const d = new Date(Date.now() - 6 * 36e5); this.eve = d.getMonth() === 11 && d.getDate() === 31; this.facts.talk = { spent: this.spent, heard: 0, calls: 0 } }
  get spent() { return +localStorage.getItem(this.eve ? 'talk eve' : 'talk before') || 0 }
  spend(s) { localStorage.setItem(this.eve ? 'talk eve' : 'talk before', this.spent + s); this.facts.talk.spent = this.spent }
  get dry() { return this.spent > (this.eve ? this.minutes : this.tries) * 60 }
  roll = []
  listen() {
    if (this.deaf && this.track) { const x = this.track; x.stop(); x.onended() }
    return this.mic ||= (async () => {
      this.sound.talks = true; this.sound.session(); const a = this.sound.at, m = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).catch(e => { this.sound.talks = false; this.sound.session(); throw e }); if (!this.wired) { await a.audioWorklet.addModule('mic-843be58d.js'); this.wired = true }
      const n = new AudioWorkletNode(a, 'mic', { numberOfOutputs: 0 }); this.ear = a.createMediaStreamSource(m); this.ear.connect(n); n.port.onmessage = e => { this.roll.push(e.data); if (this.roll.length > 14) this.roll.shift(); this.current?.send(e.data) }; this.facts.talk.mic = true
      const t = this.track = m.getAudioTracks()[0]; this.deaf = false; this.still = 0; t.onended = () => { this.deaf = true; this.track = null; n.port.onmessage = null; this.facts.talk.mic = false; this.mic = null; this.ear = null; this.meter = null }; a.resume().catch(() => {}); return true
    })().catch(e => { this.facts.errors.push('mic ' + e.name); this.deaf = true; this.mic = null; return false })
  }
  to(who) {
    this.who = who; if (!this.agents[who] || this.dry) return; let t = this.talks.get(who); if (t) { t.used = performance.now(); if (t.closed) t.held = this.roll.slice(); return t.wake() }          // counted as used from now on, or the pause before it would shut it again at once
    t = new Talk({ sound: this.sound, agent: this.agents[who], onAct: m => this.game.act(who, m), onGuests: l => this.meet(who, l), onTrouble: w => { this.refused = performance.now(); this.facts.errors.push('talk ' + w) }, onSpent: s => this.spend(s), onLive: () => { this.refused = 0; this.facts.talk.calls++; t.used = performance.now() },
      onHeard: x => { t.used = performance.now(); this.facts.talk.heard++; this.facts.talk.last = x; this.game.heard(x) }, onNote: n => { if (this.who === who) this.game.feel(n) }, onLetters: (said, times, from) => { if (this.who === who) this.game.letters(said, times, from) }, onHushed: () => { if (this.who === who) this.game.hushed() } })
    if (this.guests.length) t.tell(this.known); for (const n of this.log) t.tell(n); this.talks.set(who, t); t.used = performance.now(); t.held = this.roll.slice(); t.open()
  }
  meet(who, list) {
    const fresh = (Array.isArray(list) ? list : String(list || '').split(',')).map(x => String(x).replace(/[^\p{L}\p{M} '-]/gu, '').trim().slice(0, 30)).filter(x => x && !this.guests.includes(x)).slice(0, 12 - this.guests.length)
    if (!fresh.length) return; this.guests.push(...fresh); for (const [k, t] of this.talks) if (k !== who) t.tell(this.known)
  }
  get known() { return `[мир] Люди уже представились: ${this.guests.join(', ')}. Зови их по именам.` }
  get current() { return this.talks.get(this.who) }
  frame(t, scripted, loud, now = performance.now()) {
    this.still = this.track?.muted ? (this.still || 0) + Math.min(100, now - (this.framed || now)) : 0; this.framed = now; if (this.track) { this.deaf = this.still > 5000; this.facts.talk.mic = !this.deaf }
    for (const n of t.notes) { this.log.push(n); if (this.log.length > 24) this.log.shift(); for (const k of this.talks.values()) k.tell(n) }
    if (t.facing !== this.near) { this.near = t.facing; this.since = now }
    this.facts.talk.state = `${this.near || '-'}${scripted ? ' recorded line' : ''}${this.on ? ' hears a voice' : ''}${this.current ? this.current.closed ? ' closed' : this.current.live ? ' live' : ' opening' : ''}`
    const k = this.current, busy = !!k && (k.sounding || k.owes); this.run = this.loudIn(now) ? this.run || now : now - (this.last || 0) > 250 ? 0 : this.run; if (this.on) this.last = now; if (this.run && now - this.run > 260) { this.voiced = now; this.game.talks(); if (!this.counted) { this.counted = true; this.game.spoke() } } else if (!this.run) this.counted = false
    if (this.near && !scripted && now - this.since > 350 && !busy && now - (this.voiced || -1e9) < 1500) { if (this.near !== this.who) this.to(this.near); else if (k?.closed) this.to(this.near) }
    for (const [id, q] of this.talks) { const on = id === this.who && (!!t.facing || q.owes || q.sounding) && !scripted; if (q.hears !== on) q.listenTo(on); if (q.sounding || q.owes || q.hears && this.on) q.used = now; else if (!q.closed && now - q.used > REST) q.rest(); q.flush() }
    if (scripted && k?.sounding) k.hush()
    const c = this.current; if (c?.sounding !== this.ducked) { this.ducked = !!c?.sounding; if (!scripted) this.sound.duck(this.ducked) }
    this.game.chat(c?.sounding ? this.who : null, !!c && (c.sounding || c.owes), c?.sounding ? loud : null, c?.sounding ? this.sound.at.currentTime - this.sound.late : null); this.game.ears(!!this.facts.talk.mic, !!this.facts.talk.mic && !this.dry && !(this.refused && now - this.refused < 120000) && Object.keys(this.agents || {}).length > 0)
  }
  loudIn(now) {
    if (!this.ear) return false; const a = this.meter ||= (() => { const x = this.sound.at.createAnalyser(); x.fftSize = 1024; x.wave = new Float32Array(1024); this.ear.connect(x); return x })()
    a.getFloatTimeDomainData(a.wave); let s = 0; for (const x of a.wave) s += x * x; const v = Math.sqrt(s / 1024); this.floor = Math.min(.03, this.floor === undefined ? v : v < this.floor ? this.floor * .9 + v * .1 : this.floor * 1.0008 + 1e-7); return this.on = v > Math.max(.012, this.floor * 3)
  }
  get caption() { return this.current?.sounding ? this.current.caption : '' }
}
