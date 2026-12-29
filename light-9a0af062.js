const W = 16, H = 8, LINEAR = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2), CELLS = []
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (x + .5) / W * 2 * Math.PI, b = (y + .5) / H * Math.PI, d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; CELLS.push({ d, size: 2 * Math.PI / W * (Math.cos(y / H * Math.PI) - Math.cos((y + 1) / H * Math.PI)) }) }
const shapes = ([x, y, z]) => [.282095, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)]
const FORM = [.282095, .488603, .488603, .488603, 1.092548, 1.092548, .315392, 1.092548, .546274], SPREAD = [1, 2 / 3, 2 / 3, 2 / 3, .25, .25, .25, .25, .25], clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lum = c => .3 * c[0] + .59 * c[1] + .11 * c[2]
export class RoomLight {
  cell = CELLS.map(() => null); light = null; mean = null; grain = 0; lift = 0; n = 0
  look({ rgba, w, h, k }, m) {
    const step = 11, sums = new Map(), all = [0, 0, 0]; let count = 0; const dark = new Uint32Array(256), rough = new Uint32Array(64)
    for (let y = step >> 1; y < h; y += step) for (let x = step >> 1; x < w - 1; x += step) {
      const o = (y * w + x) * 4, r = LINEAR[rgba[o]], g = LINEAR[rgba[o + 1]], b = LINEAR[rgba[o + 2]], u = (x - k[2]) / k[0], v = (k[3] - y) / k[1]
      const dx = m[0] * u + m[4] * v - m[8], dy = m[1] * u + m[5] * v - m[9], dz = m[2] * u + m[6] * v - m[10], l = Math.hypot(dx, dy, dz), i = Math.min(H - 1, Math.acos(clamp(dy / l, -1, 1)) / Math.PI * H | 0) * W + ((Math.atan2(dz, dx) / 2 / Math.PI + 1) % 1 * W | 0) % W
      let s = sums.get(i); if (!s) sums.set(i, s = [0, 0, 0, 0]); s[0] += r; s[1] += g; s[2] += b; s[3]++; all[0] += r; all[1] += g; all[2] += b; count++
      dark[rgba[o + 1]]++; if (rgba[o + 1] > 40 && rgba[o + 1] < 210) rough[Math.min(63, Math.abs(2 * rgba[o + 1] - rgba[o - 3] - rgba[o + 5]))]++
    }
    if (!count) return; const now = all.map(v => v / count), first = !this.mean; this.mean = first ? now : this.mean.map((v, i) => v + (now[i] - v) * .12)
    for (const [i, s] of sums) { const c = [s[0] / s[3], s[1] / s[3], s[2] / s[3]], had = this.cell[i]; this.cell[i] = had ? had.map((v, q) => v + (c[q] - v) * .15) : c }
    const rank = (a, part) => { let t = 0; const n = a.reduce((x, y) => x + y, 0) * part; for (let i = 0; i < a.length; i++) if ((t += a[i]) >= n) return i; return 0 }
    this.grain += (clamp(rank(rough, .4) / 255 * .8, .004, .022) - this.grain) * (first ? 1 : .1); this.lift += (clamp(rank(dark, .02) / 255 * .55, 0, .06) - this.lift) * (first ? 1 : .1)
    if (this.n++ % 4 === 0) this.think()
  }
  think() {
    const mean = this.mean, sh = Array.from({ length: 9 }, () => [0, 0, 0]), warm = [0, 0, 0]; let weight = 0
    this.cell.forEach((c, i) => { const { d, size } = CELLS[i], v = c || mean.map(x => x * (d[1] > .3 ? 1.25 : d[1] < -.3 ? .7 : 1)), y = shapes(d); for (let k = 0; k < 9; k++) for (let q = 0; q < 3; q++) sh[k][q] += v[q] * y[k] * size; if (c) { const l = lum(c) ** 2 * size; weight += l; for (let q = 0; q < 3; q++) warm[q] += c[q] * l / Math.max(lum(c), .001) } })
    const base = sh.map((c, k) => c.map(v => v * FORM[k] * SPREAD[k])), level = Math.max(lum(base[0]), .004), toward = [lum(base[3]), lum(base[1]), lum(base[2])], pull = Math.hypot(...toward) / level
    const total = clamp((lum(mean) / .17) ** .8, .42, 1.3), tint = warm.map(v => clamp(1 + (v / Math.max(weight, 1e-6) - 1) * .6, .72, 1.3)), t = lum(tint), share = clamp(pull * 1.2, 0, 1)
    let d = pull > .02 ? toward.map(v => v / Math.hypot(...toward)) : [.38, .8, .46]; d = [d[0] * share + .25 * (1 - share), Math.max(.62, d[1]), d[2] * share + .3 * (1 - share)]; const l = Math.hypot(...d); d = d.map(v => v / l)
    const next = { dir: d, sun: tint.map(v => v / t * total * (.62 + .5 * share)), sh: new Float32Array(27), grain: this.grain, lift: this.lift }
    for (let k = 0; k < 9; k++) for (let q = 0; q < 3; q++) next.sh[k * 3 + q] = .62 * total * (k ? clamp(base[k][q] / level, -.4, .4) * .8 + (k === 1 ? .06 : 0) : tint[q] / t)
    if (!this.light) { this.light = next; return } const o = this.light, e = .25, mix = (a, b) => a + (b - a) * e; o.dir = o.dir.map((v, i) => mix(v, next.dir[i])); o.sun = o.sun.map((v, i) => mix(v, next.sun[i])); for (let i = 0; i < 27; i++) o.sh[i] = mix(o.sh[i], next.sh[i]); o.grain = next.grain; o.lift = next.lift
  }
}
