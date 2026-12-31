import { load, once, text } from './files-24509aa3.js'
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), db = x => 10 ** (x / 20)
export class Sound {
  constructor(facts = {}) { this.facts = facts; this.says = null; this.talks = false; this.onTrouble = () => {}
    const again = () => { if (!document.hidden && this.at) { this.ran = performance.now(); this.session(); this.at.resume().catch(() => {}); this.way?.play().catch(() => {}) } }
    document.addEventListener('visibilitychange', again); addEventListener('pageshow', again); addEventListener('focus', again) }
  session() { try { if (navigator.audioSession) navigator.audioSession.type = this.talks ? 'play-and-record' : 'playback' } catch (e) { this.facts.session = String(e) } }
  wake() {
    this.session(); this.ran = performance.now()
    if (!this.at) {
      const a = this.at = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); this.voice = a.createGain(); this.bells = a.createGain(); this.songs = a.createGain(); this.ear = a.createAnalyser(); this.ear.fftSize = 512; this.ear.wave = new Float32Array(512); this.end = a.createDynamicsCompressor(); Object.assign(this.end.threshold, { value: -8 }); this.end.ratio.value = 6; this.end.attack.value = .003; this.end.release.value = .15
      this.leaf = a.createBiquadFilter(); this.leaf.type = 'lowpass'; this.leaf.frequency.value = 20000; this.leaf.Q.value = .4; this.voice.connect(this.ear); this.voice.connect(this.leaf); this.leaf.connect(this.end); this.bells.connect(this.end); this.songs.connect(this.end)
      if (apple && a.createMediaStreamDestination) { const d = a.createMediaStreamDestination(), e = this.way = new Audio(); e.setAttribute('playsinline', ''); e.srcObject = d.stream; this.end.connect(d); this.lane = d } else this.end.connect(a.destination)
      a.onstatechange = () => { this.facts.sound = a.state; if (a.state !== 'running' && a.state !== 'closed' && !document.hidden) setTimeout(() => a.resume().catch(() => {}), 200) }
      setInterval(() => this.look(), 700)
    }
    const a = this.at; a.resume().catch(e => { this.facts.sound = 'resume ' + e.name }); this.way?.play().then(() => { this.facts.way = 'player' }, e => this.straight('player ' + e.name))
    const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 64, a.sampleRate); s.connect(this.end); s.start(); return a
  }
  straight(why) { if (!this.lane) return; this.facts.way = 'direct: ' + why; this.end.disconnect(this.lane); this.end.connect(this.at.destination); this.lane = null; this.way?.pause(); this.way = null }
  look() {
    const a = this.at, t = a.currentTime; if (document.hidden) return; if (this.way && this.way.paused) this.way.play().catch(() => {})
    if (t !== this.was) { this.stuck = 0; this.was = t; this.ran = performance.now(); if (this.asked) { this.asked = false; this.onTrouble(null) } return }
    this.stuck = (this.stuck || 0) + 1; if (this.stuck === 2) a.suspend().then(() => a.resume()).catch(() => {}); if (this.stuck > 3 && !this.asked) { this.asked = true; this.onTrouble(a.state) }
  }
  retry() { this.asked = false; this.stuck = 0; this.wake() }
  get alive() { return performance.now() - (this.ran || 0) < 30000 }
  get late() { return Math.min(.25, (this.at?.outputLatency || this.at?.baseLatency || 0) + (this.lane ? .04 : 0)) }

  lines = text('evening/lines.json').then(JSON.parse).catch(e => { this.facts.lines = String(e); return {} })
  ready(who) { return load(`evening/${who}.mp3`) }
  async say(id) {
    this.hush(); const turn = this.turn = (this.turn || 0) + 1, l = (await this.lines)[id]; if (!l) return false; const all = await this.ready(l.who), b = await this.at.decodeAudioData(all.slice(l.at, l.at + l.bytes).buffer); if (turn !== this.turn) return false
    const s = this.at.createBufferSource(); s.buffer = b; s.connect(this.voice); this.duck(true); s.start(); this.says = { id, s, from: this.at.currentTime, to: this.at.currentTime + b.duration }; this.facts.voiced = (this.facts.voiced || 0) + 1
    return new Promise(done => { s.onended = () => { if (this.says?.s === s) { this.says = null; this.duck(false) } done(true) } })
  }
  hush() { const s = this.says; if (s) { this.says = null; try { s.s.stop() } catch {} this.duck(false) } }
  get heard() { return this.says ? Math.max(0, this.at.currentTime - this.says.from - this.late) : null }
  get loud() { if (!this.at) return 0; const e = this.ear; e.getFloatTimeDomainData(e.wave); let v = 0; for (const x of e.wave) v += x * x; return Math.min(1, Math.sqrt(v / 512) * 5) }

  cues = text('music/cues.json').then(JSON.parse).then(c => { this.rules = c; return new Map(c.cues.map(q => [q.id, q])) }).catch(() => new Map())
  duck(on) { if (!this.songs) return; const r = this.rules || {}, g = this.songs.gain, t = this.at.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(on ? db(r.duckDb ?? -12) : 1, t, ((on ? r.attackMs : r.releaseMs) ?? 200) / 3000) }
  async play(id) {
    const q = (await this.cues).get(id); if (!q || !this.at || this.song?.id === id) return; const turn = this.tune = (this.tune || 0) + 1; let b
    try { b = await this.at.decodeAudioData((await once('music/' + q.file.replace(/^audio\//, ''))).buffer) } catch (e) { this.facts.music = String(e); return } if (turn !== this.tune) return
    this.fade(); const a = this.at, s = a.createBufferSource(), g = a.createGain(), t = a.currentTime, long = q.maxPlayMs ? q.maxPlayMs / 1000 : 1e9; s.buffer = b; s.loop = !!q.loop; s.connect(g); g.connect(this.songs); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(db(q.gainDb), t + q.fadeInMs / 1000)
    if (!q.loop) { const e = t + Math.min(long, b.duration), f = q.fadeOutMs / 1000; g.gain.setValueAtTime(db(q.gainDb), Math.max(t + q.fadeInMs / 1000, e - f)); g.gain.linearRampToValueAtTime(0, e); s.start(); s.stop(e + .05) } else s.start()
    const song = this.song = { id, s, g, out: q.fadeOutMs / 1000 }; s.onended = () => { if (this.song === song) this.song = null }
  }
  fade(seconds) { this.tune = (this.tune || 0) + 1; const o = this.song; if (!o) return; this.song = null; const t = this.at.currentTime, f = seconds ?? Math.max(.12, o.out); o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + f); try { o.s.stop(t + f + .05) } catch {} }
  shut(on) { if (!this.at || this.muffled === on) return; this.muffled = on; const t = this.at.currentTime; this.leaf.frequency.cancelScheduledValues(t); this.leaf.frequency.setTargetAtTime(on ? 1500 : 20000, t, on ? .01 : .12) }
  hum(near) {
    if (!this.at || near == null && !this.drone) return; const a = this.at, t = a.currentTime
    if (near == null) { const d = this.drone; this.drone = null; d.g.gain.setTargetAtTime(0, t, .15); for (const o of d.all) o.stop(t + 1); return }
    if (!this.drone) { const g = a.createGain(), f = a.createBiquadFilter(), w = a.createGain(), slow = a.createOscillator(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 700; slow.frequency.value = 5.5; const depth = a.createGain(); depth.gain.value = .22; slow.connect(depth); depth.connect(w.gain); w.gain.value = .75; slow.start()
      const all = [[98, 'sawtooth', .5], [147.4, 'triangle', .5], [196.8, 'sawtooth', .22], [393, 'sine', .16]].map(([hz, type, v]) => { const o = a.createOscillator(), k = a.createGain(); o.type = type; o.frequency.value = hz; k.gain.value = v; o.connect(k); k.connect(f); o.start(); return o }); f.connect(w); w.connect(g); g.connect(this.bells); this.drone = { g, f, all: [...all, slow] } }
    this.drone.g.gain.setTargetAtTime(.05 + .5 * near * near, t, .12); this.drone.f.frequency.setTargetAtTime(700 + 2300 * near * near, t, .12)          // a phone's loudspeaker gives nothing below some 400 Hz
  }
  ring(samples, rate, loop = false) { const b = this.at.createBuffer(1, samples.length, rate); b.copyToChannel(samples, 0); const s = this.at.createBufferSource(); s.buffer = b; s.loop = loop; s.connect(this.bells); s.start(); return s }
}
