const b64 = b => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s) }
const plain = s => s.replace(/\[[^\]]*\]\s*/g, '').trim()
export class Talk {
  constructor(o) { Object.assign(this, o); this.live = false; this.caption = ''; this.sources = new Set(); this.until = 0; this.quiet = []; this.past = []; this.tries = 0; this.heardAt = -1e9; this.rate = 16000; this.cut = -1; this.held = [] }
  get at() { return this.sound.at }
  get owes() { return performance.now() - this.heardAt < 5000 }
  get sounding() { return this.sources.size > 0 && this.until > this.at.currentTime }
  open() {
    this.closed = false; this.since = performance.now(); const ws = this.ws = new WebSocket('wss://api.elevenlabs.io/v1/convai/conversation?agent_id=' + this.agent)
    ws.onopen = () => ws.send(JSON.stringify({ type: 'conversation_initiation_client_data' }))
    ws.onmessage = e => { if (ws === this.ws) this.hear(JSON.parse(e.data)) }
    ws.onclose = e => { if (ws !== this.ws) return; this.count(); this.live = false; if (this.closed) return; if (this.tries++ < 3) setTimeout(() => { if (!this.closed) this.open() }, 700 * 2 ** this.tries); else { this.closed = true; this.failed = performance.now(); this.onTrouble(`closed ${e.code} ${e.reason}`.slice(0, 200)) } }
  }
  count() { if (this.live) this.onSpent?.((performance.now() - this.since) / 1000); this.since = performance.now() }
  say(o) { if (this.live && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)) }
  send(data) { if (!this.live) { if (!this.closed) { this.held.push(data); if (this.held.length > 40) this.held.shift() } return } if (this.hears && this.ws.bufferedAmount < 1e6) this.say({ user_audio_chunk: b64(data) }) }
  listenTo(on) { this.hears = on }
  tell(text) { this.quiet.push(text); if (this.quiet.length > 24) this.quiet.shift() }
  flush() { if (this.live && this.quiet.length && !this.sounding && !this.owes) this.say({ type: 'contextual_update', text: this.quiet.splice(0).join('\n') }) }
  note(text) { this.heardAt = performance.now(); if (this.live) this.say({ type: 'user_message', text }); else this.later = text }
  hush() { this.stop(); this.caption = ''; this.heardAt = -1e9; this.cut = (this.last ?? -1) + 1 }
  stop() { for (const s of this.sources) try { s.stop() } catch {} this.sources.clear(); this.until = 0; this.onHushed?.() }
  rest() { if (this.closed) return; this.closed = true; this.count(); this.live = false; this.ws?.close() }
  wake() { if (this.closed && performance.now() - (this.failed || -1e9) > 20000) { this.tries = 0; this.open() } }
  remember(who, text) { this.past.push(`${who}: ${text}`); if (this.past.length > 14) this.past.shift() }
  hear(m) {
    switch (m.type) {
      case 'conversation_initiation_metadata': {
        const o = m.conversation_initiation_metadata_event; this.id = o.conversation_id; this.rate = +/(\d+)$/.exec(o.agent_output_audio_format)?.[1] || 16000; this.live = true; this.tries = 0; this.cut = -1; this.last = -1; this.since = performance.now(); this.onLive?.()
        if (this.past.length) this.quiet.unshift('[мир] Разговор продолжается. Раньше вы говорили:\n' + this.past.join('\n')); this.flush(); for (const d of this.held.splice(0)) this.say({ user_audio_chunk: b64(d) }); if (this.later) { this.note(this.later); this.later = null } break
      }
      case 'ping': setTimeout(() => this.say({ type: 'pong', event_id: m.ping_event.event_id }), m.ping_event.ping_ms || 0); break
      case 'user_transcript': { const t = m.user_transcription_event.user_transcript?.trim(); if (t && !/^[.…\s]*$/.test(t)) { this.heardAt = performance.now(); this.remember('Игрок', t); this.onHeard?.(t) } break }
      case 'agent_response': { const t = plain(m.agent_response_event.agent_response || ''); if (t) { this.caption = t; this.remember('Ты', t) } break }
      case 'agent_response_correction': { const t = plain(m.agent_response_correction_event.corrected_agent_response || ''); if (this.past.length && t) this.past[this.past.length - 1] = 'Ты: ' + t; break }
      case 'interruption': this.cut = m.interruption_event.event_id; this.stop(); this.caption = ''; break
      case 'audio': this.last = m.audio_event.event_id; if (m.audio_event.event_id >= this.cut && this.hears && m.audio_event.audio_base_64) this.play(m.audio_event); break
      case 'client_tool_call': { const c = m.client_tool_call; if (c.tool_name === 'act') this.onAct(String(c.parameters?.move)); else if (c.tool_name === 'guests') this.onGuests?.(c.parameters?.names); if (c.expects_response) this.say({ type: 'client_tool_result', tool_call_id: c.tool_call_id, result: 'ok', is_error: false }); break }
    }
  }
  play({ audio_base_64: data, alignment: l }) {
    const s = atob(data), n = s.length >> 1; if (!n) return; const b = this.at.createBuffer(1, n, this.rate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = ((s.charCodeAt(i * 2) | s.charCodeAt(i * 2 + 1) << 8) << 16 >> 16) / 32768
    const q = this.at.createBufferSource(); q.buffer = b; q.connect(this.sound.voice); const first = !this.sounding; this.heardAt = -1e9; this.until = Math.max(this.until, this.at.currentTime + (first ? .09 : .01)); const from = this.until; q.start(from); this.until += b.duration; this.sources.add(q)
    q.onended = () => { this.sources.delete(q); if (!this.sources.size) setTimeout(() => { if (!this.sounding) this.caption = '' }, 900) }
    if (l?.chars?.length) { const note = /\[([a-z ]+)\]/.exec(l.chars.join('')); if (note) this.onNote?.(note[1])
      let said = ''; const times = []; l.chars.forEach((x, i) => { for (const y of x) { said += y; times.push(l.char_start_times_ms[i]) } }); times.push(l.char_start_times_ms.at(-1) + l.char_durations_ms.at(-1)); this.onLetters?.(said, Int32Array.from(times), from) }
  }
}
