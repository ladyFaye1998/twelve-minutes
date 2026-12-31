
export const W = 256, H = 448
const F = 1.3875 * W, GW = W >> 2, GH = H >> 2, N = GW * GH, CLASSES = 150, MEAN = [.485, .456, .406], STD = [.229, .224, .225]
const WALL = [0, 1, 25, 42, 48, 22, 27, 100, 148, 134, 43, 144, 82, 142, 89, 130, 141, 143]
const FLAT = [14, 18, 63, 8, 35, 10, 44, 50, 58, 146], FLOOR = [3, 28, 6, 11, 13, 52], PERSON = 12
const NONE = 255          // wall and floor both at once: not in the picture, or somebody stands before it

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export function upright(f, out) {
  const m = f.camera, R = [m[0], m[1], m[2]], U = [m[4], m[5], m[6]], w = [-m[8], -m[9], -m[10]], l = Math.hypot(w[0], w[2]) || 1e-6, r = [-w[2] / l, 0, w[0] / l], u = [-r[2] * w[1], r[2] * w[0] - r[0] * w[2], r[0] * w[1]]
  const [fx, fy, cx, cy] = f.k, ax = fx * dot(r, R) / F, ay = -fy * dot(r, U) / F, bx = -fx * dot(u, R) / F, by = fy * dot(u, U) / F, { rgba, w: fw, h: fh } = f, n = W * H, seen = new Uint8Array(N)
  const v = H / 2 - Math.min(48, Math.max(0, fh * F / fy / 2 - H / 2)) * Math.min(1, Math.max(0, 1 + w[1] / .35))
  if (!out) { for (let i = 0; i < N; i++) { const X = i % GW * 4 + 2 - W / 2, Y = (i / GW | 0) * 4 + 2 - v, px = cx + ax * X + bx * Y, py = cy + ay * X + by * Y; seen[i] = px >= 0 && py >= 0 && px < fw && py < fh ? 1 : 0 } return { o: [m[12], m[13], m[14]], r, u, w, v, seen } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let a = 0, b = 0, c = 0, k = 0
    for (let q = 0; q < 4; q++) { const X = x + .25 + .5 * (q & 1) - W / 2, Y = y + .25 + .5 * (q >> 1) - v, px = Math.floor(cx + ax * X + bx * Y), py = Math.floor(cy + ay * X + by * Y)
      if (px < 0 || py < 0 || px >= fw || py >= fh) continue; const i = (py * fw + px) * 4; a += rgba[i]; b += rgba[i + 1]; c += rgba[i + 2]; k++ }
    const i = y * W + x; if (!k) { out[i] = out[n + i] = out[2 * n + i] = 0; continue } k *= 255
    out[i] = (a / k - MEAN[0]) / STD[0]; out[n + i] = (b / k - MEAN[1]) / STD[1]; out[2 * n + i] = (c / k - MEAN[2]) / STD[2]; if ((x & 3) === 2 && (y & 3) === 2) seen[(y >> 2) * GW + (x >> 2)] = 1
  }
  return { o: [m[12], m[13], m[14]], r, u, w, v, seen }
}

export function shares(logits) {
  const out = new Uint8Array(3 * N), kind = new Uint8Array(CLASSES); for (const c of WALL) kind[c] = 1; for (const c of FLAT) kind[c] = 2; for (const c of FLOOR) kind[c] = 3; kind[PERSON] = 4
  const top = new Float32Array(N).fill(-1e9), sum = new Float32Array(5 * N)
  for (let c = 0; c < CLASSES; c++) for (let i = 0, o = c * N; i < N; i++) if (logits[o + i] > top[i]) top[i] = logits[o + i]
  for (let c = 0; c < CLASSES; c++) for (let i = 0, o = c * N, s = kind[c] * N; i < N; i++) { const d = logits[o + i] - top[i]; if (d > -9) sum[s + i] += Math.exp(d) }
  for (let i = 0; i < N; i++) { const all = 255 / (sum[i] + sum[N + i] + sum[2 * N + i] + sum[3 * N + i] + sum[4 * N + i]); if (sum[4 * N + i] * all > 128) { out[i * 3] = out[i * 3 + 2] = NONE; continue } for (let k = 0; k < 3; k++) out[i * 3 + k] = sum[(k + 1) * N + i] * all }
  return out
}

const RAD = Math.PI / 180, STEP = .1, ROWS = 11, ROW = .2, LOW = .15, FREE = 10          // along the wall, up the wall and before it, in metres
const MOST = 120, NEAR = .45, FAR = 5.5
function put(looks, dx, dz, turn, ox = 0, oz = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), spin = v => { const x = v[0], z = v[2]; v[0] = x * c + z * s; v[2] = z * c - x * s }
  for (const l of looks) { l.o[0] -= ox; l.o[2] -= oz; spin(l.o); l.o[0] += ox + dx; l.o[2] += oz + dz; spin(l.r); spin(l.u); spin(l.w); l.by = 1; l.feet = feet(l) }
}
export class Walls {
  constructor() { this.clear() }
  clear() { this.looks = []; this.old = null; this.found = null; this.was = null; this.leaps = null; this.moved = 0; this.n = 0 }

  ready(f) {
    const m = f.camera, now = f.timeMs ?? f.now ?? 0, old = this.was; this.was = { b: [m[8], m[9], m[10]], now }
    if (f.ok === false || m[9] < -.35 || m[9] > .85) return false
    if (!old || now - old.now > 1000 || now <= old.now) return true
    return Math.acos(Math.min(1, dot(old.b, this.was.b))) < 1.1 * Math.max(60, now - old.now) / 1000
  }

  see(f, lens, shares, ground) {
    const high = lens.o[1] - ground; if (!(high > .5 && high < 2.4)) return false
    if (f.size && this.size && Math.abs(f.size / this.size - 1) > .01) this.clear(); this.size = f.size
    if (this.leaps !== null && f.leaps !== this.leaps && f.leaps - this.leaps !== this.moved && this.looks.length) { if (this.looks.length > 3 || !this.old) { this.old = this.looks; this.oldWalls = null; this.since = 0 } this.looks = [] }
    this.leaps = f.leaps; this.moved = 0; const cells = shares.slice(); for (let i = 0; i < N; i++) if (!lens.seen[i]) cells[i * 3] = cells[i * 3 + 2] = NONE
    const l = { o: lens.o.slice(), r: lens.r.slice(), u: lens.u.slice(), w: lens.w.slice(), v: lens.v, high, by: 1, cells, n: this.n++, t: f.now ?? f.timeMs ?? 0 }; l.feet = feet(l); this.looks.push(l); this.thin(); this.found = null
    if (this.old && ++this.since > 1) { const by = this.same(); if (by) { put(this.old, by.dx, by.dz, by.turn); this.looks = this.old.concat(this.looks); this.old = null; this.thin() } else if (this.since > 60) this.old = null }
    return true
  }
  thin() { while (this.looks.length > MOST) { let best = 0, least = 1e9; for (let i = 0; i < this.looks.length - 20; i++) for (let j = i + 1; j < this.looks.length; j++) { const a = this.looks[i], b = this.looks[j], d = Math.hypot(a.o[0] - b.o[0], a.o[2] - b.o[2]) + 2 * (1 - dot(a.w, b.w)); if (d < least) { least = d; best = i } } this.looks.splice(best, 1) } }

  move(dx, dz, turn = 0, ox = 0, oz = 0) { put(this.looks, dx, dz, turn, ox, oz); if (this.old) put(this.old, dx, dz, turn, ox, oz); this.oldWalls = this.before = this.found = null; this.moved++ }
  mended({ x, z, turn, was, now }, sure) {
    if (this.leaps === was) put(this.looks, x, z, turn); else if (this.old) this.looks = []; else if (!sure) return          // of what was seen between two jumps nobody knows where it lies
    if (sure && this.old) { this.looks = this.old.concat(this.looks); this.old = null; this.thin() }
    this.leaps = now; this.moved = 0; this.found = this.before = this.oldWalls = null
  }
  keep(now) { if (this.leaps === now) { this.old = this.before = this.oldWalls = this.found = null } }
  same() {
    const now = this.looks.flatMap(l => l.feet).filter(q => q.nx || q.nz); if (now.length < 40) return null; const was = this.oldWalls ||= stretch(this.old), here = stretch(this.looks); if (!was.length || !here.length) return null
    let all = 0; for (const q of now) all += q.wide
    const judge = (way, dx, dz) => { const c = Math.cos(way), s = Math.sin(way), hit = new Map(), on = []; let sum = 0
      for (const q of now) { const x0 = q.x - dx, z0 = q.z - dz, x = x0 * c + z0 * s, z = z0 * c - x0 * s, nx = q.nx * c + q.nz * s, nz = q.nz * c - q.nx * s; for (const w of was) { const e = w.nx * x + w.nz * z - w.d, t = w.nx * z - w.nz * x; if (Math.abs(e) < .05 + q.s && w.nx * nx + w.nz * nz > .9 && t > w.lo - .3 && t < w.hi + .3) { sum += q.wide; hit.set(w, (hit.get(w) || 0) + q.wide); on.push([w, e, x, z, q]); break } } }
      return { way, dx, dz, hit, on, share: sum / all, good: sum / all - .12 * Math.hypot(dx, dz) - .3 * Math.abs(way) } }
    let best = null; for (const a of here.slice(0, 5)) for (const b of was) { const way = near(Math.atan2(a.nz, a.nx) - Math.atan2(b.nz, b.nx), 2 * Math.PI); if (Math.abs(way) > 20 * RAD) continue
      const c = Math.cos(way), s = Math.sin(way), off = a.d - b.d, shifts = [[a.nx * off, a.nz * off]]
      for (const e of here.slice(0, 5)) for (const g of was) { const nx = g.nx * c - g.nz * s, nz = g.nz * c + g.nx * s, det = a.nx * e.nz - a.nz * e.nx; if (Math.abs(det) < .5 || nx * e.nx + nz * e.nz < .98) continue; const o = e.d - g.d; shifts.push([(off * e.nz - o * a.nz) / det, (a.nx * o - e.nx * off) / det]) }
      for (const [dx, dz] of shifts) if (Math.hypot(dx, dz) < 1.5) { const j = judge(way, dx, dz); if (!best || j.good > best.good) best = j } }
    if (!best) return null
    for (let go = 0; go < 5; go++) { const A = [[1e-3, 0, 0, 0], [0, 1e-3, 0, 0], [0, 0, 1e-3, 0]], c = Math.cos(best.way), s = Math.sin(best.way)
      for (const [w, e, x, z, q] of best.on) { const g = [w.nx * z - w.nz * x, -(w.nx * c - w.nz * s), -(w.nx * s + w.nz * c)], v = q.wide / (.02 + q.s) ** 2 / 1000; for (let i = 0; i < 3; i++) { for (let k = 0; k < 3; k++) A[i][k] += v * g[i] * g[k]; A[i][3] -= v * g[i] * e } }
      const by = solve(A), j = judge(best.way + by[0], best.dx + by[1], best.dz + by[2]); if (j.share < best.share * .95) break; best = j }
    if (best.share < .6) return null; const on = [...best.hit].filter(([, much]) => much > .12 * all).map(([w]) => w); return on.some(a => on.some(b => Math.abs(a.nx * b.nx + a.nz * b.nz) < .8)) ? { dx: best.dx, dz: best.dz, turn: -best.way } : null
  }

  get walls() { return (this.found ||= find(this.looks)).walls }
  get spots() {
    this.found ||= find(this.looks); if (!this.old || this.found.spots.some(s => s.sure > .4 && !s.front)) return this.found.spots
    if (this.before?.of !== this.old) this.before = { of: this.old, spots: find(this.old).spots.map(s => ({ ...s, sure: s.sure * .5, worth: s.worth * .5, stale: true })) }
    return [...this.found.spots, ...this.before.spots].sort((a, b) => !!a.front - !!b.front || b.worth - a.worth)
  }
  refine(spot) {
    const p = [], tx = -spot.nz, tz = spot.nx, half = (spot.wide || 1.5) / 2 + .3, stay = { x: spot.x, z: spot.z, nx: spot.nx, nz: spot.nz, sure: 0 }; let looks = 0
    for (let i = this.looks.length - 1; i >= 0 && looks < 8; i--) { let some = 0; for (const f of this.looks[i].feet) { const o = this.looks[i].o, q = { ...f, x: o[0] + f.X * f.raw, z: o[2] + f.Z * f.raw, w: f.q }, x = q.x - spot.x, z = q.z - spot.z; if (Math.abs(x * spot.nx + z * spot.nz) < .35 && Math.abs(x * tx + z * tz) < half && (!q.nx && !q.nz || q.nx * spot.nx + q.nz * spot.nz > .85)) { p.push(q); some++ } } if (some > 4) looks++ }
    if (p.length < 8) return stay
    const l = fit(p, { nx: spot.nx, nz: spot.nz, d: spot.x * spot.nx + spot.z * spot.nz }, .3, spot.young ? null : Math.atan2(spot.nz, spot.nx), .08, 26); if (!l) return stay
    const off = l.d - (spot.x * l.nx + spot.z * l.nz); return { x: spot.x + l.nx * off, z: spot.z + l.nz * off, nx: l.nx, nz: l.nz, sure: Math.min(1, looks / 4) }
  }
}

const got = [0, 0, 0]
function at(l, x, y, z) {          // x, y, z: from the camera, along right, up and forward
  if (z < .05) return false; const px = (x / z * F + W / 2) / 4 - .5, py = (l.v - y / z * F) / 4 - .5; if (!(px >= 0 && py >= 0 && px <= GW - 1 && py <= GH - 1)) return false
  const a = Math.min(GW - 2, px | 0), b = Math.min(GH - 2, py | 0), s = px - a, t = py - b, c = l.cells, i = (b * GW + a) * 3, j = i + GW * 3
  if (c[i] === NONE && c[i + 2] === NONE || c[i + 3] === NONE && c[i + 5] === NONE || c[j] === NONE && c[j + 2] === NONE || c[j + 3] === NONE && c[j + 5] === NONE) return false
  for (let k = 0; k < 3; k++) got[k] = ((c[i + k] * (1 - s) + c[i + 3 + k] * s) * (1 - t) + (c[j + k] * (1 - s) + c[j + 3 + k] * s) * t) / 255
  return true
}

const FINE = .4 * RAD, DOWN = -64 * RAD, UP = 10 * RAD
export const LIFT = .25 * RAD
function feet(l) {
  const out = [], n = Math.round((UP - DOWN) / FINE), fl = new Float32Array(n + 1), wa = new Float32Array(n + 1), ba = new Float32Array(n + 1), way = Math.atan2(l.w[0], -l.w[2])
  for (let j = -55; j <= 55; j++) {
    const a = way + j * RAD, X = Math.sin(a), Z = -Math.cos(a), hr = X * l.r[0] + Z * l.r[2], hu = X * l.u[0] + Z * l.u[2], hw = X * l.w[0] + Z * l.w[2]; if (hw < .2) continue
    let lo = -1, hi = -1; for (let i = 0; i < n; i++) { const e = DOWN + i * FINE, t = Math.tan(e); if (at(l, hr, hu + t * l.u[1], hw + t * l.w[1])) { if (lo < 0) lo = i; hi = i; fl[i + 1] = fl[i] + got[2]; wa[i + 1] = wa[i] + got[0] + got[1]; ba[i + 1] = ba[i] + got[0] } else if (lo >= 0) break; else fl[i + 1] = wa[i + 1] = ba[i + 1] = 0 }
    if (hi - lo < 9) continue; let best = -1, most = .45, bare = 0
    for (let i = lo + 3; i <= hi - 5; i++) { const b = Math.max(lo, i - 9), t = Math.min(hi + 1, i + 11), s = (fl[i] - fl[b]) / (i - b) * (wa[t] - wa[i]) / (t - i); if (s > most * (best < 0 ? 1 : 1.12)) { most = s; best = i; bare = (ba[t] - ba[i]) / (wa[t] - wa[i]) } }
    if (best < 0) continue
    let e = DOWN + (best - .5) * FINE, near = 9; for (let i = Math.max(lo, best - 6); i < Math.min(hi, best + 6); i++) { const p = fl[i + 1] - fl[i] - wa[i + 1] + wa[i], q = fl[i + 2] - fl[i + 1] - wa[i + 2] + wa[i + 1]; if (p > 0 && q <= 0) { const v = i + p / (p - q); if (Math.abs(v - best + .5) < near) { near = Math.abs(v - best + .5); e = DOWN + v * FINE } } }
    e += LIFT; if (e > -8 * RAD) continue; const far = l.high / Math.tan(-e); if (far < NEAR || far > FAR) continue
    out.push({ j, x: l.o[0] + X * far, z: l.o[2] + Z * far, X, Z, far, raw: far, q: most, s: .009 * (l.high * l.high + far * far) / l.high, bare, nx: 0, nz: 0, look: l })
  }
  for (const p of out) { let m = 0, mx = 0, mz = 0, xx = 0, xz = 0, zz = 0; for (const q of out) if (Math.abs(q.j - p.j) <= 7 && Math.abs(q.far - p.far) < .5) { m++; mx += q.x; mz += q.z } if (m < 5) continue; mx /= m; mz /= m
    for (const q of out) if (Math.abs(q.j - p.j) <= 7 && Math.abs(q.far - p.far) < .5) { const x = q.x - mx, z = q.z - mz; xx += x * x; xz += x * z; zz += z * z }
    const t = .5 * Math.atan2(2 * xz, xx - zz), rest = (xx * Math.sin(t) ** 2 + zz * Math.cos(t) ** 2 - 2 * xz * Math.sin(t) * Math.cos(t)) / m; if (Math.sqrt(Math.max(0, rest)) > .03 + p.s) continue
    p.nx = -Math.sin(t); p.nz = Math.cos(t); if (p.nx * p.X + p.nz * p.Z > 0) { p.nx = -p.nx; p.nz = -p.nz } }
  return out
}

function fit(p, l, gate, main = null, least = .08, most = 14) {
  let { nx, nz, d } = l, k = 0, rest = 0, long = 0
  for (let go = 0; go < 9; go++) {
    const g = Math.max(least, gate * (1 - go / 6)); let s = 0, mx = 0, mz = 0, xx = 0, xz = 0, zz = 0; k = 0; rest = 0
    const each = f => { for (const q of p) { const c = -(nx * q.X + nz * q.Z); if (c < .12 || (q.nx || q.nz) && q.nx * nx + q.nz * nz < .85) continue; const e = nx * q.x + nz * q.z - d, by = .02 + q.s * c, a = Math.abs(e) / (g + by); if (a < 1) f(q, q.w * (1 - a * a) ** 2 / (by * by), e) } }
    each((q, w, e) => { s += w; mx += w * q.x; mz += w * q.z; k++; rest += w * e * e }); if (k < 6) return null; mx /= s; mz /= s
    each((q, w) => { const x = q.x - mx, z = q.z - mz; xx += w * x * x; xz += w * x * z; zz += w * z * z })
    let a = Math.atan2(Math.cos(.5 * Math.atan2(2 * xz, xx - zz)), -Math.sin(.5 * Math.atan2(2 * xz, xx - zz))); const was = Math.atan2(l.nz, l.nx); a = was + near(a - was, Math.PI)
    if (main !== null) { const m = was + near(main - was, Math.PI / 2), sharp = Math.sqrt((xx - zz) ** 2 + 4 * xz * xz) * 8 / k, hold = 1 / (1.2 * RAD) ** 2; if (Math.abs(near(a - m, Math.PI)) < 9 * RAD) a = (a * sharp + m * hold) / (sharp + hold) }
    if (Math.abs(a - was) > most * RAD) return null
    nx = Math.cos(a); nz = Math.sin(a); d = nx * mx + nz * mz; rest = Math.sqrt(rest / s); long = Math.sqrt((xx + zz) / s)
  }
  return { nx, nz, d, k, rest, long }
}
function solve(A) { for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j < 4; j++) A[k][j] -= f * A[i][j] } return A.map((r, i) => r[3] / r[i]) }
const near = (a, turn) => a - turn * Math.round(a / turn)

const BIN = .02, BINS = 800
function lines(all) {
  let cx = 0, cz = 0; for (const q of all) { cx += q.x / all.length; cz += q.z / all.length }
  const way = new Float32Array(90), ran = all.filter(q => q.nx || q.nz); for (const q of ran) { const a = Math.atan2(q.nz, q.nx) / RAD, w = q.w * q.wide * (q.bare > .6 ? 1 : .03); for (let k = -4; k <= 4; k++) way[((Math.round(a) + k) % 90 + 90) % 90] += w * Math.exp(-(((Math.round(a) + k - a) / 2) ** 2)) }
  let main = 0; for (let i = 1; i < 90; i++) if (way[i] > way[main]) main = i; main *= RAD
  let out = [], left = all
  for (let pass = 0; pass < 2; pass++) {
    out = []; left = all
    for (let side = 0; side < 4; side++) {
      const a = main + side * Math.PI / 2, nx = Math.cos(a), nz = Math.sin(a), row = new Float32Array(BINS); let mine = all.filter(q => (q.nx || q.nz) && q.nx * nx + q.nz * nz > .9)
      for (let go = 0; go < 8 && mine.length > 5; go++) {
        row.fill(0); for (const q of mine) { const c = -(nx * q.X + nz * q.Z), by = .02 + q.s * c, m = (nx * (q.x - cx) + nz * (q.z - cz)) / BIN + BINS / 2, r = Math.ceil(2 * by / BIN); for (let i = Math.max(0, Math.round(m) - r); i <= Math.min(BINS - 1, Math.round(m) + r); i++) row[i] += q.w * q.wide * Math.exp(-.5 * ((i - m) * BIN / by) ** 2) }
        let best = 0; for (let i = 1; i < BINS; i++) if (row[i] > row[best]) best = i; if (row[best] < .5) break
        const d = (best - BINS / 2) * BIN + nx * cx + nz * cz, l = fit(mine, { nx, nz, d }, .1, main, .05), gone = l || { nx, nz, d }, n = mine.length
        mine = mine.filter(q => Math.abs(gone.nx * q.x + gone.nz * q.z - gone.d) > .05 + q.s); if (l) out.push(l); if (mine.length === n) break
      }
    }
    if (pass || !out.length) break; let c = 0, s = 0; const plain = all.filter(q => q.bare > .6); for (const l of out) { const f = fit(plain, l, .1, null, .05); if (!f) continue; const w = (f.long / Math.max(.02, f.rest)) ** 2 * Math.min(60, f.k), a = 4 * Math.atan2(f.nz, f.nx); c += w * Math.cos(a); s += w * Math.sin(a) } if (c || s) main += near(Math.atan2(s, c) / 4 - main, Math.PI / 2)
  }
  left = all.filter(q => (q.nx || q.nz) && !out.some(l => Math.abs(l.nx * q.x + l.nz * q.z - l.d) < .1 + q.s && l.nx * q.nx + l.nz * q.nz > .85))
  const HEADS = 120, tally = new Float32Array(HEADS * BINS / 2)
  for (let go = 0; go < 5 && left.length > 12; go++) {
    tally.fill(0); for (const q of left) { const mid = Math.round(Math.atan2(q.nz, q.nx) / RAD / 3); for (let h = mid - 3; h <= mid + 3; h++) { const a = 3 * h * RAD, nx = Math.cos(a), nz = Math.sin(a), b = (nx * (q.x - cx) + nz * (q.z - cz)) / BIN / 2 + BINS / 4, i = Math.floor(b); if (i < 1 || i >= BINS / 2 - 2) continue; const o = ((h % HEADS + HEADS) % HEADS) * BINS / 2, w = q.w * q.wide; tally[o + i] += w * (1 - b + i); tally[o + i + 1] += w * (b - i) } }
    let best = 0, most = 0; for (let i = 1; i < tally.length - 1; i++) { const v = tally[i] + tally[i - 1] + tally[i + 1]; if (v > most) { most = v; best = i } } if (most < 1.2) break
    const a = 3 * RAD * Math.floor(best / (BINS / 2)), nx = Math.cos(a), nz = Math.sin(a), g = { nx, nz, d: (best % (BINS / 2) - BINS / 4) * BIN * 2 + nx * cx + nz * cz }, l = fit(left, g, .15, null, .06), o = l || g, n = left.length
    left = left.filter(q => Math.abs(o.nx * q.x + o.nz * q.z - o.d) > .1 + q.s || o.nx * q.nx + o.nz * q.nz < .7); if (l && Math.abs(near(Math.atan2(l.nz, l.nx) - main, Math.PI / 2)) > 8 * RAD) out.push({ ...l, odd: true }); if (left.length === n) break
  }
  return { out, main }
}

function weigh(looks) { const all = looks.flatMap(l => l.feet), last = looks[looks.length - 1]?.n; for (const q of all) { q.w = q.q * .5 ** ((last - q.look.n) / 80); q.wide = Math.min(.12, q.far * RAD / Math.max(.25, q.nx || q.nz ? -(q.nx * q.X + q.nz * q.Z) : 1)) } return all }
function agree(looks, all) {
  let r = lines(all); for (let go = 0; go < 3 && looks.length > 1; go++) {
    let most = 0; for (const l of looks) { let aa = 0, ab = 0, k = 0
      for (const q of l.feet) { let best = null, off = .3; for (const w of r.out) { const c = w.nx * q.X + w.nz * q.Z; if (c > -.2 || (q.nx || q.nz) && w.nx * q.nx + w.nz * q.nz < .9) continue; const e = Math.abs(w.nx * q.x + w.nz * q.z - w.d) / (1 + w.k / 400); if (e < off) { off = e; best = w } } if (!best) continue
        const c = best.nx * q.X + best.nz * q.Z, a = q.raw * c, v = q.q / (.03 + q.s * -c) ** 2 * (1 - (off / .3) ** 2) ** 2; aa += v * a * a; ab += v * a * (best.d - best.nx * l.o[0] - best.nz * l.o[2]); k++ }
      const part = 6 / Math.max(6, k), hold = 1 / .025 ** 2, by = Math.min(1.08, Math.max(.92, (ab * part + hold) / (aa * part + hold))); most = Math.max(most, Math.abs(by - l.by)); l.by = by; for (const q of l.feet) { q.far = q.raw * by; q.x = l.o[0] + q.X * q.far; q.z = l.o[2] + q.Z * q.far } }
    r = lines(all); if (most < .004) break
  }
  return r
}
function stretch(looks) {
  const all = weigh(looks); if (all.length < 12) return []; const { out } = agree(looks, all)
  for (const l of out) { l.lo = 1e9; l.hi = -1e9; l.much = 0; for (const q of all) if (Math.abs(l.nx * q.x + l.nz * q.z - l.d) < .05 + q.s && l.nx * q.nx + l.nz * q.nz > .9) { const t = l.nx * q.z - l.nz * q.x; l.lo = Math.min(l.lo, t); l.hi = Math.max(l.hi, t); l.much += q.wide * q.w } }
  return out.filter(l => l.much > .4).sort((a, b) => b.much - a.much)
}
function find(looks) {
  const all = weigh(looks); if (all.length < 12) return { walls: [], spots: [] }
  const { out: walls, main } = agree(looks, all), spots = []; for (const l of walls) { l.off = near(Math.atan2(l.nz, l.nx) - main, Math.PI / 2) / RAD; const v = votes(l, looks, all); if (v) spots.push(...pieces(l, v, main, false), ...pieces(l, v, main, true)) }
  spots.sort((a, b) => !!a.front - !!b.front || b.worth - a.worth); const kept = []
  for (const s of spots) if (!kept.some(k => k.nx * s.nx + k.nz * s.nz > .9 && Math.abs(k.nx * (s.x - k.x) + k.nz * (s.z - k.z)) < .3 && Math.abs(k.nx * (s.z - k.z) - k.nz * (s.x - k.x)) < (k.wide + s.wide) / 2 - .2)) kept.push(s)
  return { walls, spots: kept }
}

function votes(l, looks, all) {
  const { nx, nz, d } = l, tx = -nz, tz = nx; let lo = 1e9, hi = -1e9; const on = []
  for (const q of all) { const e = nx * q.x + nz * q.z - d; if (Math.abs(e) > .35 || nx * q.X + nz * q.Z > -.12) continue; const s = tx * q.x + tz * q.z; on.push([s, e, q]); if (Math.abs(e) < .06 + q.s) { if (s < lo) lo = s; if (s > hi) hi = s } }
  if (hi < lo) return null; lo = Math.floor(lo / STEP) - 2; hi = Math.ceil(hi / STEP) + 2; const n = Math.min(160, hi - lo), wall = new Float32Array(n * ROWS), flat = new Float32Array(n * ROWS), sum = new Float32Array(n * ROWS), floor = new Float32Array(n * FREE), fsum = new Float32Array(n * FREE), gone = new Float32Array(n), gsum = new Float32Array(n), foot = new Float32Array(n), fw = new Float32Array(n)
  for (const [s, e, q] of on) { const m = s / STEP - lo - .5, by = .02 + q.s * -(nx * q.X + nz * q.Z), w = q.w / (by * by) * 4e-4; for (let i = Math.max(0, Math.ceil(m - 2)); i <= Math.min(n - 1, m + 2); i++) { const v = w * (1 - Math.abs(i - m) / 2.5); foot[i] += v * e; fw[i] += v } }
  for (const v of looks) {
    const away = nx * v.o[0] + nz * v.o[2] - d; if (away < .35 || away > FAR) continue; const old = .5 ** ((looks[looks.length - 1].n - v.n) / 160), high = v.high * v.by
    for (let i = 0; i < n; i++) {
      const s = (lo + i + .5) * STEP, X = nx * d + tx * s - v.o[0], Z = nz * d + tz * s - v.o[2], far = Math.hypot(X, Z), slant = away / far; if (slant < .22 || far > 6) continue
      const x = X * v.r[0] + Z * v.r[2], u = X * v.u[0] + Z * v.u[2], z = X * v.w[0] + Z * v.w[2]; if (z < .1 && u < 0) continue; const w = old * Math.min(1, slant / .5) * Math.min(1, 3.5 / far)
      const ax = nx * v.r[0] + nz * v.r[2], au = nx * v.u[0] + nz * v.u[2], aw = nx * v.w[0] + nz * v.w[2]          // a metre out of the wall, seen from the camera
      let before = -1; for (let k = 0; k < FREE; k++) { const b = .2 * k + .2, y = -high; if (at(v, x + ax * b, u + au * b + y * v.u[1], z + aw * b + y * v.w[1])) { if (!k) before = got[2]; floor[i * FREE + k] += w * got[2]; fsum[i * FREE + k] += w } }
      let through = -1; for (const b of [-.35, -.7]) { const y = -high; if (at(v, x + ax * b, u + au * b + y * v.u[1], z + aw * b + y * v.w[1])) through = Math.max(through, got[2]) } if (through >= 0) { gone[i] += w * through; gsum[i] += w }
      const trust = through > .5 ? 0 : before < 0 ? .5 : .25 + .75 * before
      for (let k = 0; k < ROWS; k++) { const y = LOW + k * ROW - high; if (at(v, x, u + y * v.u[1], z + y * v.w[1])) { const g = w * (through > .5 ? 1 : trust); if (through <= .5) { wall[i * ROWS + k] += g * got[0]; flat[i * ROWS + k] += g * (got[0] + got[1]) } sum[i * ROWS + k] += g } }
    }
  }
  return { lo, n, on, wall, flat, sum, floor, fsum, gone, gsum, foot, fw }
}
function pieces(l, v, main, front) {
  const { nx, nz, d } = l, tx = -nz, tz = nx, { lo, n, on, sum, floor, fsum, gone, gsum, foot, fw } = v, wall = front ? v.flat : v.wall
  const tall = new Float32Array(n), free = new Float32Array(n), maybe = new Uint8Array(n), out = []
  for (let i = 0; i < n; i++) {
    const known = fw[i] >= .15 && fsum[i * FREE] >= .3; if (fw[i] >= .15 && Math.abs(foot[i] / fw[i]) > .08 || fsum[i * FREE] >= .3 && floor[i * FREE] / fsum[i * FREE] < .45 || gsum[i] > 0 && gone[i] / gsum[i] > .35) continue; maybe[i] = known ? 0 : 1
    let top = 0, miss = 0; for (let k = 0; k < ROWS && k - top < 5; k++) { const s = sum[i * ROWS + k]; if (s < .25) continue; if (wall[i * ROWS + k] / s >= .55) { top = k + 1; miss = 0 } else if (++miss > 1) break } tall[i] = top ? LOW + (top - .5) * ROW : 0
    for (let k = 0; k < FREE; k++) { const s = fsum[i * FREE + k]; if (s < .2 || floor[i * FREE + k] / s < .5) break; free[i] = .2 * k + .3 }
  }
  const taken = new Uint8Array(n)
  for (const need of [2, 1.6, 1.2]) for (let i = 0; i < n;) { if (!(tall[i] >= need) || taken[i] || maybe[i]) { i++; continue } let e = i + 1; for (let k = e, gap = 0; k < n && !taken[k]; k++) if (tall[k] >= need && !maybe[k]) { e = k + 1; gap = 0 } else if (++gap > (tall[k] >= need || maybe[k] ? 5 : 1)) break
    if (e - i >= 7) {
      let high = 9, fr = [], share = 0, m = 0; for (let k = i; k < e; k++) { taken[k] = 1; high = Math.min(high, maybe[k] || tall[k] < need ? 9 : tall[k]); if (!maybe[k]) fr.push(free[k]); for (let q = 0; q < ROWS && LOW + q * ROW < need; q++) if (sum[k * ROWS + q] > 0) { share += wall[k * ROWS + q] / sum[k * ROWS + q]; m++ } }
      const wide = (e - i) * STEP, s = (lo + (i + e) / 2) * STEP, mine = on.filter(o => Math.abs(o[0] - s) < wide / 2 + .1 && Math.abs(o[1]) < .15).map(o => o[2]), g = fit(mine, l, .08, l.odd ? null : main, .05) || l, looks = new Set(mine.map(q => q.look)).size, by = g.d - (g.nx * (nx * d + tx * s) + g.nz * (nz * d + tz * s))
      fr.sort((a, b) => a - b); const sure = (1 - Math.exp(-looks / 4)) * share / m * Math.min(1, .04 / Math.max(.02, g.rest)) ** .5 * (l.odd ? .6 : 1) * (front ? .5 : 1)
      out.push({ x: nx * d + tx * s + g.nx * by, z: nz * d + tz * s + g.nz * by, nx: g.nx, nz: g.nz, wide, high: Math.min(high, 2.35), free: fr[fr.length >> 1], sure, looks, last: mine.reduce((a, q) => Math.max(a, q.look.t), 0), worth: Math.min(1, wide / 2) * Math.min(1, high / 2) * Math.min(1, .4 + fr[fr.length >> 1] / 1.5) * sure, ...(front && { front }) }) } i = e }
  return out
}
