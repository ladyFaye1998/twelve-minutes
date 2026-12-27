registerProcessor('mic', class extends AudioWorkletProcessor {
  constructor() { super(); this.out = new Int16Array(1600); this.n = 0; this.at = 0; this.sum = 0; this.count = 0 }
  process([[x]]) {
    if (x) for (const v of x) { this.sum += v; this.count++; this.at += 16000 / sampleRate; if (this.at >= 1) { this.at -= 1; this.out[this.n++] = Math.max(-1, Math.min(1, this.sum / this.count)) * 32767; this.sum = this.count = 0; if (this.n === 1600) { this.port.postMessage(this.out.slice().buffer); this.n = 0 } } }
    return true
  }
})
