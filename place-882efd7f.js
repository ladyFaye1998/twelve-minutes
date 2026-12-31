export const W = 320, H = 704
export const N = 400, D = 64
const fit = f => { const k = W / f.w; return { k, dy: (H - f.h * k) / 2 } }

let grey = new Float32Array(0)
export function prepare(f, out = new Float32Array(W * H)) {
  const { rgba, w, h } = f, n = w * h, { k, dy } = fit(f); if (grey.length < n) grey = new Float32Array(n)
  for (let i = 0, o = 0; i < n; i++, o += 4) grey[i] = (.299 * rgba[o] + .587 * rgba[o + 1] + .114 * rgba[o + 2]) / 255
  for (let y = 0; y < H; y++) {
    const v = Math.min(h - 1, Math.max(0, (y + .5 - dy) / k - .5)), a = v | 0, t = v - a, p = a * w, q = Math.min(h - 1, a + 1) * w
    for (let x = 0; x < W; x++) { const u = Math.min(w - 1, Math.max(0, (x + .5) / k - .5)), b = u | 0, s = u - b, c = Math.min(w - 1, b + 1); out[y * W + x] = (grey[p + b] * (1 - s) + grey[p + c] * s) * (1 - t) + (grey[q + b] * (1 - s) + grey[q + c] * s) * t }
  }
  return out
}

const map = new Float32Array(W * H), FW = W >> 3, FH = H >> 3
export function points(answer, f) {
  const { k, dy } = fit(f), where = W * H, top = Math.max(4, dy + 4), low = Math.min(H - 5, H - dy - 5), found = []
  for (let r = 0, o = where; r < FH; r++) for (let c = 0; c < FW; c++) for (let y = 0; y < 8; y++) { const q = (r * 8 + y) * W + c * 8; for (let x = 0; x < 8; x++) map[q + x] = answer[o++] }
  for (let y = Math.ceil(top); y <= low; y++) for (let x = 4; x < W - 4; x++) {
    const i = y * W + x, v = map[i]; if (v < .03) continue
    let most = true; for (let b = -2; b <= 2 && most; b++) for (let a = -2; a <= 2; a++) { const u = map[i + b * W + a]; if (u > v || u === v && (b < 0 || b === 0 && a < 0)) { most = false; break } }
    if (most) found.push(i)
  }
  found.sort((a, b) => map[b] - map[a])
  const full = new Uint8Array(4 * 9), pick = []; for (const i of found) { const c = ((i / W | 0) / 80 | 0) * 4 + (i % W) / 80 | 0; if (full[c] >= 30) continue; full[c]++; pick.push(i); if (pick.length === N) break }
  const n = pick.length, xy = new Float32Array(2 * n), how = new Float32Array(n), d = new Int8Array(D * n), b = new Int32Array(2 * n), one = new Float32Array(D)
  pick.forEach((i, j) => {
    let s = 0, sx = 0, sy = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const v = map[i + q * W + p]; s += v; sx += p * v; sy += q * v }
    const x = i % W + sx / s, y = (i / W | 0) + sy / s, u = Math.min(FW - 1, Math.max(0, (x + .5) / 8 - .5)), v = Math.min(FH - 1, Math.max(0, (y + .5) / 8 - .5)), c = u | 0, r = v | 0, a = u - c, e = v - r, c1 = Math.min(FW - 1, c + 1), r1 = Math.min(FH - 1, r + 1)
    xy[2 * j] = (x + .5) / k - .5; xy[2 * j + 1] = (y + .5 - dy) / k - .5; how[j] = map[i]
    const p = (r * FW + c) * D, q = (r * FW + c1) * D, g = (r1 * FW + c) * D, z = (r1 * FW + c1) * D, wp = (1 - e) * (1 - a), wq = (1 - e) * a, wg = e * (1 - a), wz = e * a; let l = 0
    for (let m = 0; m < D; m++) { const t = one[m] = wp * answer[p + m] + wq * answer[q + m] + wg * answer[g + m] + wz * answer[z + m]; l += t * t }
    l = 127 / Math.sqrt(l + 1e-9); for (let m = 0; m < D; m++) { d[j * D + m] = Math.round(one[m] * l); if (one[m] > 0) b[2 * j + (m >> 5)] |= 1 << (m & 31) }
  })
  return { n, xy, how, d, b, w: f.w, h: f.h }
}

const TAU = 2 * Math.PI, wrap = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a }
const yaw = m => Math.atan2(m[8], m[10])
const bits = v => { v -= v >>> 1 & 0x55555555; v = (v & 0x33333333) + (v >>> 2 & 0x33333333); return Math.imul(v + (v >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24 }
function solve(A, b, n) {
  const m = Float64Array.from(A), r = new Float64Array(n * n), x = new Float64Array(n); for (let i = 0; i < n; i++) r[i * n + i] = 1
  for (let c = 0; c < n; c++) {
    let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(m[i * n + c]) > Math.abs(m[p * n + c])) p = i
    if (!(Math.abs(m[p * n + c]) > 1e-12)) return null
    if (p !== c) for (let j = 0; j < n; j++) { let t = m[p * n + j]; m[p * n + j] = m[c * n + j]; m[c * n + j] = t; t = r[p * n + j]; r[p * n + j] = r[c * n + j]; r[c * n + j] = t }
    const d = 1 / m[c * n + c]; for (let j = 0; j < n; j++) { m[c * n + j] *= d; r[c * n + j] *= d }
    for (let i = 0; i < n; i++) if (i !== c) { const t = m[i * n + c]; if (t) for (let j = 0; j < n; j++) { m[i * n + j] -= t * m[c * n + j]; r[i * n + j] -= t * r[c * n + j] } }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) x[i] += r[i * n + j] * b[j]
  return { x, inv: r }
}

function view(f, seen, rise, floor) {
  const v = { ...seen, m: Float64Array.from(f.camera), k: Array.from(f.k), r: new Float64Array(seen.n), q: new Float64Array(seen.n) }; rays(v); depths(v, f); v.m[13] += rise; v.ground = floor; return v
}
function rays(v) { const { n, m, xy } = v, [fx, fy, cx, cy] = v.k, a = v.a = new Float64Array(3 * n); for (let i = 0; i < n; i++) { const x = (xy[2 * i] - cx) / fx, y = (cy - xy[2 * i + 1]) / fy; for (let c = 0; c < 3; c++) a[3 * i + c] = m[c] * x + m[4 + c] * y - m[8 + c] } }

function depths(v, f) {
  const { n, m, xy, w } = v, [fx, fy, cx, cy] = v.k, at = f.at, eu = [], ev = [], er = []; if (!at) return
  for (let i = 0; i + 2 < at.length; i += 3) {
    const x = at[i] - m[12], y = at[i + 1] - m[13], z = at[i + 2] - m[14], d = -(x * m[8] + y * m[9] + z * m[10]); if (!(d > .2 && d < 12)) continue
    const u = cx + fx * (x * m[0] + y * m[1] + z * m[2]) / d, t = cy - fy * (x * m[4] + y * m[5] + z * m[6]) / d; if (u > -20 && t > -20 && u < w + 20 && t < v.h + 20) { eu.push(u); ev.push(t); er.push(1 / d) }
  }
  const far = (.17 * w) ** 2, near = [], dist = []
  for (let i = 0; i < n; i++) {
    near.length = dist.length = 0; const u = xy[2 * i], t = xy[2 * i + 1]
    for (let j = 0; j < eu.length; j++) { const d = (eu[j] - u) ** 2 + (ev[j] - t) ** 2; if (d > far || near.length === 7 && d >= dist[6]) continue; let p = near.length < 7 ? near.length : 6; while (p > 0 && dist[p - 1] > d) { near[p] = near[p - 1]; dist[p] = dist[p - 1]; p-- } near[p] = j; dist[p] = d }
    if (!near.length) continue
    const rho = er[near[0]], touch = dist[0] < (.018 * w) ** 2; let best = null
    if (near.length > 2) {
      const A = new Float64Array(9), b = new Float64Array(3), slope = (.35 * rho) ** -2; A[4] = A[8] = slope
      for (const j of near) { const x = (eu[j] - u) / 100 * 480 / w, y = (ev[j] - t) / 100 * 480 / w, g = (.05 * er[j] * er[j] + .01 * rho * (1 + x * x + y * y)) ** -2, c = [1, x, y]; for (let a = 0; a < 3; a++) { b[a] += g * c[a] * er[j]; for (let e = 0; e < 3; e++) A[a * 3 + e] += g * c[a] * c[e] } }
      const s = solve(A, b, 3); if (s) { let e = 0; for (const j of near) e = Math.max(e, Math.abs(er[j] - s.x[0] - s.x[1] * (eu[j] - u) / 100 * 480 / w - s.x[2] * (ev[j] - t) / 100 * 480 / w)); const wrong = Math.sqrt(s.inv[0]); if (e < .09 * s.x[0] && s.x[0] > .08 && wrong < .12 * s.x[0]) best = [s.x[0], (wrong + .02 * s.x[0]) ** -2] }
    }
    if (!best && touch) best = [rho, (.07 * rho * rho + .03 * rho) ** -2]
    if (best) { v.r[i] = best[0]; v.q[i] = best[1] }
  }
}

const LIKE = .80 * 127 * 127
function alike(a, b, known) {
  const na = a.n, nb = b.n, A = a.d, B = b.d, ab = a.b, bb = b.b, top = new Int32Array(na).fill(LIKE), who = new Int32Array(na).fill(-1), topB = new Int32Array(nb).fill(LIKE), whoB = new Int32Array(nb).fill(-1), out = []
  for (let j = 0; j < nb; j++) {
    if (known && !(b.r[j] > 0)) continue
    const p = bb[2 * j], q = bb[2 * j + 1], o = j * D
    for (let i = 0; i < na; i++) {
      if (bits(ab[2 * i] ^ p) + bits(ab[2 * i + 1] ^ q) > 17) continue
      let s = 0; for (let c = i * D, e = o, end = c + D; c < end; c += 4, e += 4) s += A[c] * B[e] + A[c + 1] * B[e + 1] + A[c + 2] * B[e + 2] + A[c + 3] * B[e + 3]
      if (s > top[i]) { top[i] = s; who[i] = j } if (s > topB[j]) { topB[j] = s; whoB[j] = i }
    }
  }
  for (let i = 0; i < na; i++) if (who[i] >= 0 && whoB[who[i]] === i) out.push(i, who[i], top[i] / 16129)
  return out
}

function told(v, i, r, q) {
  if (!(v.r[i] > 0)) { v.r[i] = r; v.q[i] = q; return }
  const off = (v.r[i] - r) ** 2 / (1 / v.q[i] + 1 / q); if (off < 9) { const s = v.q[i] + q; v.r[i] = (v.r[i] * v.q[i] + r * q) / s; v.q[i] = Math.min(s, (.012 * v.r[i]) ** -2) } else if (q > v.q[i]) { v.r[i] = r; v.q[i] = q / 3 } else v.q[i] /= 2
}
function measure(a, b) {
  const t = [b.m[12] - a.m[12], b.m[13] - a.m[13], b.m[14] - a.m[14]]; if (Math.hypot(...t) < .07) return 0
  const p = alike(a, b), f = a.k[0], g = b.k; let n = 0
  for (let c = 0; c < p.length; c += 3) {
    const i = 3 * p[c], j = 3 * p[c + 1], x = a.a, y = b.a, aa = x[i] ** 2 + x[i + 1] ** 2 + x[i + 2] ** 2, bb = y[j] ** 2 + y[j + 1] ** 2 + y[j + 2] ** 2, ab = x[i] * y[j] + x[i + 1] * y[j + 1] + x[i + 2] * y[j + 2], at = x[i] * t[0] + x[i + 1] * t[1] + x[i + 2] * t[2], bt = y[j] * t[0] + y[j + 1] * t[1] + y[j + 2] * t[2], d = aa * bb - ab * ab
    if (d < aa * bb * 4e-4) continue
    const za = (at * bb - bt * ab) / d, zb = (at * ab - bt * aa) / d; if (!(za > .25 && zb > .25 && za < 12 && zb < 12)) continue
    const X = [a.m[12] + za * x[i] - b.m[12], a.m[13] + za * x[i + 1] - b.m[13], a.m[14] + za * x[i + 2] - b.m[14]], z = -(X[0] * b.m[8] + X[1] * b.m[9] + X[2] * b.m[10]), u = g[2] + g[0] * (X[0] * b.m[0] + X[1] * b.m[1] + X[2] * b.m[2]) / z, v = g[3] - g[1] * (X[0] * b.m[4] + X[1] * b.m[5] + X[2] * b.m[6]) / z
    if (Math.hypot(u - b.xy[2 * p[c + 1]], v - b.xy[2 * p[c + 1] + 1]) > .012 * a.w) continue
    const wide = Math.sqrt(Math.max(1e-9, t[0] ** 2 + t[1] ** 2 + t[2] ** 2 - at * at / aa)), s = .006 * a.w / (f * wide); told(a, p[c], 1 / za, s ** -2); told(b, p[c + 1], 1 / zb, s ** -2); n++
  }
  return n
}

/** Where the phone stands, from points of its picture whose places in the room are known. Which way is up is known to about a degree, the heading to some degrees, the height to a few centimetres.
 * s: i (point of the picture), X (place in the room, three each), A (which way it lay seen from where it was measured, for one metre along that view), E (error along it, metres). v: the picture, with the place the engine believes in. */
function stand(v, s, least = 10) {
  const M = s.i.length; if (M < least) return null
  const { m, k: [fx, fy, cx, cy], w, h, xy, a } = v, near = (.014 * w) ** 2, stamp = new Int32Array(v.n); let turnNo = 0
  const agree = (t, x, y, z, skip) => {
    const c = Math.cos(t), e = Math.sin(t); let sum = 0; turnNo++
    for (let j = 0; j < M; j++) { if (skip && skip[j] || stamp[s.i[j]] === turnNo) continue
      const px = s.X[3 * j] - x, py = s.X[3 * j + 1] - y, pz = s.X[3 * j + 2] - z, qx = px * c - pz * e, qz = pz * c + px * e, d = -(qx * m[8] + py * m[9] + qz * m[10]); if (d < .15) continue
      const i = 2 * s.i[j], g = (cx + fx * (qx * m[0] + py * m[1] + qz * m[2]) / d - xy[i]) ** 2 + (cy - fy * (qx * m[4] + py * m[5] + qz * m[6]) / d - xy[i + 1]) ** 2; if (g < near) { sum += 1 - g / near; stamp[s.i[j]] = turnNo } }
    return sum
  }
  const guesses = [], search = (goes, skip) => {
    let best = { score: 0 }
    for (let go = 0; go < goes; go++) {
      const top = Math.min(M, 8 + Math.floor(M * Math.min(1, go / goes * 1.6))), p = Math.floor(random() * top), q = Math.floor(random() * top); if (p === q || skip && (skip[p] || skip[q])) continue
      const i = s.i[p], j = s.i[q]; if (Math.abs(xy[2 * i] - xy[2 * j]) + Math.abs(xy[2 * i + 1] - xy[2 * j + 1]) < .12 * w) continue
      let P = 3 * i, Q = 3 * j, U = 3 * p, V = 3 * q; if (Math.abs(a[P + 1]) < Math.abs(a[Q + 1])) { [P, Q] = [Q, P]; [U, V] = [V, U] } if (Math.abs(a[P + 1]) < .04) continue
      const dx = s.X[U] - s.X[V], dy = s.X[U + 1] - s.X[V + 1], dz = s.X[U + 2] - s.X[V + 2], al = dy / a[P + 1], be = a[Q + 1] / a[P + 1], ex = be * a[P] - a[Q], ez = be * a[P + 2] - a[Q + 2], A = ex * ex + ez * ez, B = al * (a[P] * ex + a[P + 2] * ez), C = al * al * (a[P] ** 2 + a[P + 2] ** 2) - dx * dx - dz * dz, R = B * B - A * C
      if (A < 1e-6 || R < 0) continue
      for (const sign of [1, -1]) {
        const zq = (-B + sign * Math.sqrt(R)) / A, zp = al + be * zq; if (!(zq > .2 && zp > .2 && zq < 12 && zp < 12)) continue
        const hx = zp * a[P] - zq * a[Q], hz = zp * a[P + 2] - zq * a[Q + 2], t = wrap(Math.atan2(dx, dz) - Math.atan2(hx, hz)); if (Math.abs(t) > .3) continue
        const c = Math.cos(t), e = Math.sin(t), y = s.X[U + 1] - zp * a[P + 1]; if (Math.abs(y - m[13]) > .35) continue
        const x = s.X[U] - zp * (a[P] * c + a[P + 2] * e), z = s.X[U + 2] - zp * (a[P + 2] * c - a[P] * e), score = agree(t, x, y, z, skip); if (!skip && score > 3) guesses.push([score, t, x, y, z]); if (score > best.score) best = { score, t, x, y, z }
      }
    }
    return best
  }
  const first = search(500); if (first.score < least * .45) return null
  const got = settle(v, s, first); if (!got || got.n < least) return null
  const all = [got], away = (g, t, x, z) => Math.hypot(x - g.at[0], z - g.at[2]) + 2 * Math.abs(wrap(t - g.turn)), other = search(160, got.fits); guesses.sort((p, q) => q[0] - p[0])
  for (const [score, t, x, y, z] of guesses) { if (score < first.score * .5 || all.length > 3) break; if (all.some(g => away(g, t, x, z) < .3)) continue; const g = settle(v, s, { t, x, y, z }); if (g) all.push(g) }
  if (other.score > Math.max(4.5, .3 * first.score)) { const left = { i: [], X: [], A: [], E: [] }; got.fits.forEach((x, j) => { if (x) return; left.i.push(s.i[j]); left.E.push(s.E[j]); for (let c = 0; c < 3; c++) { left.X.push(s.X[3 * j + c]); left.A.push(s.A[3 * j + c]) } }); const g = settle(v, left, other); if (g) all.push(g) }
  return all
}
function own(v, g) {
  const best = new Map(); let sum = 0
  g.fits.forEach((x, q) => { if (!x) return; const i = g.s.i[q], u = g.near[g.s.K[q]], j = g.s.J[q], o = i * D; let one = 0, two = 0
    for (let k = 0; k < u.n; k++) { const far = (u.xy[2 * k] - u.xy[2 * j]) ** 2 + (u.xy[2 * k + 1] - u.xy[2 * j + 1]) ** 2 > (.03 * u.w) ** 2; if (k !== j && !far) continue; let l = 0; for (let e = 0, t = k * D; e < D; e++) l += v.d[o + e] * u.d[t + e]; if (k === j) one = l; else if (l > two) two = l }
    best.set(i, Math.max(best.get(i) ?? 0, (16129 - two) / Math.max(1, 16129 - one))) })
  for (const x of best.values()) if (x > 1.3) sum++; return sum
}
function tiles(v) { const side = .027 * v.w, of = []; for (let i = 0; i < v.n; i++) (of[(v.xy[2 * i + 1] / side | 0) * 64 + (v.xy[2 * i] / side | 0)] ||= []).push(i); return { side, of } }
function again(v, g, views) {
  const { k: [fx, fy, cx, cy], w, h, xy, n } = v, grid = v.grid ||= tiles(v), near = views.map(u => [dist(u.m, g.m) + 1.5 * apart(u.m, g.m), u]).filter(x => x[0] < 1.7).sort((p, q) => p[0] - q[0]).slice(0, 7).map(x => x[1]), top = new Int32Array(n), who = new Int32Array(n)
  for (const wide of [.026, .015]) {
    const m = g.m, r2 = (wide * w) ** 2, s = { i: [], X: [], A: [], E: [], K: [], J: [] }, cells = new Int32Array(32), cell = (U, V) => Math.min(3, U / w * 4 | 0) + 4 * Math.min(7, V / h * 8 | 0); let should = 0
    near.forEach((u, c) => {
      top.fill(.74 * 16129); who.fill(-1); const [ox, oy, oz] = [u.m[12] - g.at[0], u.m[13] - g.at[1], u.m[14] - g.at[2]]
      for (let j = 0; j < u.n; j++) {
        if (!(u.r[j] > 0)) continue; const z = 1 / u.r[j], x = ox + z * u.a[3 * j], y = oy + z * u.a[3 * j + 1], q = oz + z * u.a[3 * j + 2], d = -(x * m[8] + y * m[9] + q * m[10]); if (d < .25) continue
        const U = cx + fx * (x * m[0] + y * m[1] + q * m[2]) / d, V = cy - fy * (x * m[4] + y * m[5] + q * m[6]) / d; if (U < .02 * w || V < .02 * w || U > .98 * w || V > h - .02 * w) continue
        should++; cells[cell(U, V)]++; let best = .74 * 16129, i = -1; for (let gy = Math.max(0, (V / grid.side | 0) - 1), to = (V / grid.side | 0) + 1; gy <= to; gy++) for (let gx = Math.max(0, (U / grid.side | 0) - 1), end = (U / grid.side | 0) + 1; gx <= end; gx++) for (const a of grid.of[gy * 64 + gx] || []) { const p = xy[2 * a] - U, t = xy[2 * a + 1] - V; if (p * p + t * t > r2) continue; let l = 0; for (let e = a * D, o = j * D, to = e + D; e < to; e++, o++) l += v.d[e] * u.d[o]; if (l > best) { best = l; i = a } }
        if (i >= 0 && best > top[i]) { top[i] = best; who[i] = j }
      }
      for (let i = 0; i < n; i++) { const j = who[i]; if (j < 0) continue; const z = 1 / u.r[j]; s.i.push(i); s.J.push(j); s.K.push(c); s.E.push(z * z / Math.sqrt(u.q[j])); for (let a = 0; a < 3; a++) { s.X.push(u.m[12 + a] + z * u.a[3 * j + a]); s.A.push(u.a[3 * j + a]) } }
    })
    const t = settle(v, s, { t: g.turn, x: g.at[0], y: g.at[1], z: g.at[2] }); if (!t) return null; g = t; g.s = s; g.near = near; let f = 0; for (const x of g.fits) f += x; g.share = f / Math.max(1, should); const met = new Set(), high = new Set(); g.fits.forEach((x, j) => { if (!x) return; const i = s.i[j]; met.add(cell(xy[2 * i], xy[2 * i + 1])); if (s.X[3 * j + 1] > (v.ground ?? 0) + .12) high.add(i) }); let a = 0, b = 0; cells.forEach((x, c) => { if (x < 4) return; a++; if (met.has(c)) b++ }); g.cover = b / Math.max(1, a); g.high = high.size
  }
  return g
}
function settle(v, s, { t, x, y, z }) {
  const { k: [fx, fy, cx, cy], w, xy } = v, M = s.i.length, m = turned(v.m, t), c = [x, y, z], tip = [0, 0], px = .0045 * w, fits = new Uint8Array(M); let inv, sum, n, deep, last = 0
  for (let go = 0; go < 9; go++) {
    const A = new Float64Array(36), b = new Float64Array(6), lean = (.012) ** -2, final = go === 8, gate = go < 2 ? 40 : go < 4 ? 20 : 11; sum = 0; n = 0; const seen = new Set(); deep = []
    A[0] = A[14] = lean; b[0] = -lean * tip[0]; b[2] = -lean * tip[1]
    for (let j = 0; j < M; j++) {
      const Y = [s.X[3 * j] - c[0], s.X[3 * j + 1] - c[1], s.X[3 * j + 2] - c[2]], q = [0, 1, 2].map(r => m[4 * r] * Y[0] + m[4 * r + 1] * Y[1] + m[4 * r + 2] * Y[2]), d = -q[2]; fits[j] = 0; if (d < .15) continue
      const i = s.i[j], U = q[0] / d, V = q[1] / d, eu = xy[2 * i] - cx - fx * U, ev = xy[2 * i + 1] - cy + fy * V; if (eu * eu + ev * ev > (.06 * w) ** 2) continue
      const J = r => { const gx = m[r], gy = m[4 + r], gz = m[8 + r]; return [fx * (gx + U * gz) / d, -fy * (gy + V * gz) / d] }, Jx = J(0), Jy = J(1), Jz = J(2)
      const g0 = Jx[0] * s.A[3 * j] + Jy[0] * s.A[3 * j + 1] + Jz[0] * s.A[3 * j + 2], g1 = Jx[1] * s.A[3 * j] + Jy[1] * s.A[3 * j + 1] + Jz[1] * s.A[3 * j + 2], e2 = (s.E[j] / px) ** 2, loss = e2 / (1 + (g0 * g0 + g1 * g1) * e2), along = g0 * eu + g1 * ev, off = (eu * eu + ev * ev - along * along * loss) / (px * px)
      if (off > gate || eu * eu + ev * ev > (.03 * w) ** 2) continue
      fits[j] = 1; if (!seen.has(i)) { seen.add(i); n++; deep.push(d) } sum += off; const W = 1 / (1 + off / 5) / (px * px)
      const L = [[0, -Y[2], Y[1]], [Y[2], 0, -Y[0]], [-Y[1], Y[0], 0]], R = new Float64Array(12)
      for (let p = 0; p < 3; p++) { R[p] = -(Jx[0] * L[p][0] + Jy[0] * L[p][1] + Jz[0] * L[p][2]); R[6 + p] = -(Jx[1] * L[p][0] + Jy[1] * L[p][1] + Jz[1] * L[p][2]) } R[3] = -Jx[0]; R[4] = -Jy[0]; R[5] = -Jz[0]; R[9] = -Jx[1]; R[10] = -Jy[1]; R[11] = -Jz[1]
      const w00 = W * (1 - g0 * g0 * loss), w01 = -W * g0 * g1 * loss, w11 = W * (1 - g1 * g1 * loss)
      for (let p = 0; p < 6; p++) { const h0 = R[p] * w00 + R[6 + p] * w01, h1 = R[p] * w01 + R[6 + p] * w11; b[p] += h0 * eu + h1 * ev; for (let r = 0; r < 6; r++) A[p * 6 + r] += h0 * R[r] + h1 * R[6 + r] }
    }
    if (n < 6) return null; const r = solve(A, b, 6); if (!r) return null; inv = r.inv; if (final) break
    const [wx, wy, wz, sx, sy, sz] = r.x; tip[0] += wx; tip[1] += wz; for (let q = 0; q < 12; q += 4) { const a0 = m[q], a1 = m[q + 1], a2 = m[q + 2]; m[q] += wy * a2 - wz * a1; m[q + 1] += wz * a0 - wx * a2; m[q + 2] += wx * a1 - wy * a0 } tidy(m); c[0] += sx; c[1] += sy; c[2] += sz
    last = Math.abs(sx) + Math.abs(sy) + Math.abs(sz)
  }
  const loose = Math.max(1, sum / Math.max(1, fits.reduce((a, b) => a + b, 0) * 2 - 6)); m[12] = c[0]; m[13] = c[1]; m[14] = c[2]
  const parts = new Set(); for (let j = 0; j < M; j++) if (fits[j]) parts.add((xy[2 * s.i[j]] / w * 4 | 0) + 4 * (xy[2 * s.i[j] + 1] / v.h * 8 | 0))
  return { m, at: c, turn: wrap(yaw(m) - yaw(v.m)), tip, n, parts: parts.size, fits, error: Math.sqrt(loose * (inv[21] + inv[28] + inv[35])), twist: Math.sqrt(loose * inv[7]), last }
}
function tidy(m) { let l = Math.hypot(m[8], m[9], m[10]); for (let i = 8; i < 11; i++) m[i] /= l; const d = m[0] * m[8] + m[1] * m[9] + m[2] * m[10]; for (let i = 0; i < 3; i++) m[i] -= d * m[8 + i]; l = Math.hypot(m[0], m[1], m[2]); for (let i = 0; i < 3; i++) m[i] /= l; m[4] = m[9] * m[2] - m[10] * m[1]; m[5] = m[10] * m[0] - m[8] * m[2]; m[6] = m[8] * m[1] - m[9] * m[0] }
function turned(p, t) { const m = Float64Array.from(p), c = Math.cos(t), s = Math.sin(t); for (const q of [0, 4, 8]) { const x = p[q], z = p[q + 2]; m[q] = x * c + z * s; m[q + 2] = z * c - x * s } return m }
const put = ({ a, b, turn, size }, x, y, z) => { const c = Math.cos(turn), s = Math.sin(turn), u = (x - a[0]) * size, v = (z - a[2]) * size; return [b[0] + u * c + v * s, b[1] + (y - a[1]) * size, b[2] + v * c - u * s] }
let seed = 1; const random = () => { seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; let t = Math.imul(seed ^ seed >>> 12, 0x297a2d39); return ((t ^ t >>> 15) >>> 0) / 4294967296 }

const MANY = 260, dist = (a, b) => Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]), apart = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[8] * b[8] + a[9] * b[9] + a[10] * b[10])))
function move(v, { a, b, turn, size }, part = 1) {
  const k = size ** part, s = { a, b: b.map((x, i) => a[i] + (x - a[i]) * part), turn: turn * part, size: k }, at = put(s, v.m[12], v.m[13], v.m[14]), m = turned(v.m, s.turn); m[12] = at[0]; m[13] = at[1]; m[14] = at[2]; v.m = m
  for (let i = 0; i < v.n; i++) { v.r[i] /= k; v.q[i] *= k * k } rays(v)
}
const back = ({ a, b, turn, size }) => ({ a: b, b: a, turn: -turn, size: 1 / size })
const plain = ({ from, to, turn, size = 1, y = 0, high = 0 }) => ({ a: [from[0], high, from[1]], b: [to[0], high + y, to[1]], turn, size })

/**
 * Knows the room by its looks. As long as the engine keeps its place, pictures are kept with the places of their points. After a loss every new picture is compared with them, and once two looks say the same, it is known by how much the world has to be put right.
 * It would rather say nothing than something wrong.
 */
export class Place {
  constructor() { this.clear() }
  clear() { this.truth = { views: [], looks: [] }; this.lost = []; this.loose = []; this.linked = true; this.leaps = null; this.gone = false; this.part = 0; this.way = 0; this.good = 0; this.last = null; this.eyed = null; this.lift = null; this.base = 0; this.rise = 0; this.floor = null; this.metre = null; this.lookAt = -1e9; this.turnOf = 0; this.why = '' }
  get all() { return [...this.truth.views, ...this.loose, ...this.lost.flatMap(l => l.views)] }
  get size() { const all = this.all; return { views: all.length, bytes: all.reduce((s, v) => s + v.n * (8 + 4 + 64 + 8 + 16 + 24) + 200, 0) } }

  ready(f) {
    const now = f.now ?? performance.now(), m = f.camera, was = this.eyed, gap = was ? (now - was.now) / 1000 : 9; this.eyed = { now, m: Float32Array.from(m) }
    if (f.ok === false) { this.gone = true; return false }
    if (gap > .005 && gap < .7 && apart(m, was.m) / gap > .7 || now - this.lookAt < (this.linked ? 600 : 330)) return false
    let s = 0, d = 0, n = 0; for (let i = 0, step = 4 * Math.max(1, Math.floor(f.w * f.h / 700)) + 4; i < f.rgba.length; i += step) { const g = f.rgba[i + 1]; s += g; d += g * g; n++ } s /= n
    if (s < 14 || d / n - s * s < 25) return false
    this.lookAt = now; return true
  }

  see(f, seen) {
    if (f.ok === false) { this.gone = true; return null }
    if (f.size && this.metre && Math.abs(f.size / this.metre - 1) > 1e-5) this.grown(f.size / this.metre); this.metre = f.size ?? null
    const leaps = f.leaps ?? 0; if (this.leaps !== null && leaps !== this.leaps || this.gone) this.tear(); this.leaps = leaps; this.gone = false
    const lift = f.lift ?? 0; this.lift ??= lift; this.floor ??= f.ground ?? null; const rise = this.rise = this.base + this.lift - lift, v = view(f, seen, rise, this.floor ?? 0); v.yaw = yaw(v.m); v.part = this.part; if (this.last) this.way += dist(v.m, this.last.m) + .3 * apart(v.m, this.last.m); v.way = this.way; this.last = v; let fix = null
    if (this.linked) {
      const old = this.truth.views.filter(u => (u.part !== v.part || v.way - u.way > 4) && dist(u.m, v.m) < 1.6 && apart(u.m, v.m) < .6).sort((p, q) => this.fits(p, v) - this.fits(q, v))
      if (old.length && this.find(v, this.truth, old.slice(0, 3), old)) fix = this.judge(v, this.truth)
    } else {
      if (this.find(v, this.truth, this.like(v, this.truth.views, 5))) fix = this.judge(v, this.truth)
      if (!this.linked && !fix && this.lost.length) { const l = this.lost[this.turnOf++ % this.lost.length]; if (this.find(v, l, this.like(v, l.views, 3))) { const s = this.agree(l, v); if (s) { for (const u of l.views) { move(u, back(s)); u.part = -1; this.loose.push(u) } this.lost.splice(this.lost.indexOf(l), 1) } } }
    }
    this.keep(v); return fix
  }
  fits(u, v) { return dist(u.m, v.m) + 1.5 * apart(u.m, v.m) + (u.part === v.part ? .02 * u.way / (v.way + 1) : 0) }

  like(v, views, many) {
    const up = m => Math.asin(Math.max(-1, Math.min(1, m[9]))), all = views.filter(u => Math.abs(wrap(yaw(u.m) - v.yaw)) < .75 && Math.abs(up(u.m) - up(v.m)) < .75); if (all.length <= many) return all
    const b = v.b, n = v.n, votes = all.map(u => { let s = 0; for (let j = 0, c = 0; j < u.n && c < 110; j++) { if (!(u.r[j] > 0)) continue; c++; const p = u.b[2 * j], q = u.b[2 * j + 1]; let l = 14; for (let i = 0; i < n; i++) { const h = bits(b[2 * i] ^ p) + bits(b[2 * i + 1] ^ q); if (h < l) l = h } s += 14 - l } return s })
    return all.map((u, i) => [votes[i], u]).sort((p, q) => q[0] - p[0]).slice(0, many).map(x => x[1])
  }

  find(v, pool, views, round = pool.views) {
    this.why = 'nothing to compare with'; if (!views.length) return false
    const rows = []; let s = { i: [], X: [], A: [], E: [], K: [] }; views.forEach((u, c) => { const p = alike(v, u, true); for (let q = 0; q < p.length; q += 3) rows.push([p[q], p[q + 1], p[q + 2], u, c]) })
    rows.sort((p, q) => q[2] - p[2]); for (const [i, j, , u, c] of rows) { const z = 1 / u.r[j], e = z * z / Math.sqrt(u.q[j]); if (e > .3 * z) continue; s.i.push(i); s.K.push(c); s.E.push(e); for (let c = 0; c < 3; c++) { s.X.push(u.m[12 + c] + z * u.a[3 * j + c]); s.A.push(u.a[3 * j + c]) } }
    const all = new Set(s.i).size; this.why = all + ' alike'; const first = stand(v, s); if (!first) return false
    let g = null, rival = 0; for (const c of first) { const a = again(v, c, round); if (!a) continue; const same = g && Math.hypot(a.at[0] - g.at[0], a.at[2] - g.at[2]) < Math.max(.1, 3 * g.error) && Math.abs(wrap(a.turn - g.turn)) < .05; if (!g || a.n > g.n) { if (g && !same) rival = Math.max(rival, g.n); g = a } else if (!same) rival = Math.max(rival, a.n) }
    this.got = g; if (!g) return false; g.rival = rival / g.n; g.own = own(v, g); s = g.s
    this.why = `${g.n} of ${all} in ${g.parts} parts, error ${(g.error * 100).toFixed(1)} cm, share ${g.share.toFixed(2)}, cover ${g.cover.toFixed(2)}, ${g.high} above the floor, ${g.own} like no other, rival ${g.rival.toFixed(2)}, up ${((g.at[1] - v.m[13]) * 100).toFixed(0)} cm, turn ${(g.turn * 57.3).toFixed(1)}`
    if (g.n < 20 || g.parts < 5 || g.error > .07 || g.rival > .9 || g.high < 10 || g.cover < .5 || g.own < 8 || Math.abs(g.at[1] - v.m[13]) > .25 || Math.abs(g.turn) > .18) return false
    const strong = g.n >= 36 && g.parts >= 7 && g.rival < .75 && g.own >= Math.max(20, .35 * g.n)
    const l = [], w = [], once = new Set(); for (let j = 0; j < s.i.length; j++) { const i = s.i[j]; if (!g.fits[j] || !(v.r[i] > 0) || once.has(i)) continue; once.add(i); const d = -((s.X[3 * j] - g.at[0]) * g.m[8] + (s.X[3 * j + 1] - g.at[1]) * g.m[9] + (s.X[3 * j + 2] - g.at[2]) * g.m[10]); l.push(Math.log(d * v.r[i])); w.push(1 / (1 / (v.q[i] * v.r[i] ** 2) + (s.E[j] / d) ** 2 + 4e-4)) }
    let long = 0, vague = 9; if (l.length > 5) { const o = l.map((_, i) => i).sort((p, q) => l[p] - l[q]), half = w.reduce((a, b) => a + b, 0) / 2; let c = 0; for (const i of o) { c += w[i]; if (c >= half) { long = l[i]; break } } for (let go = 0; go < 4; go++) { let a = 0, b = 0; l.forEach((x, i) => { const y = w[i] / (1 + (x - long) ** 2 * w[i] / 4); a += y; b += y * x }); long = b / a; vague = 2.2 / Math.sqrt(a) + .008 } }
    if (Math.abs(long) > .3 + 2 * vague) { this.why += `, metre ${Math.exp(long).toFixed(2)}`; return false }
    pool.looks.push({ a: [v.m[12], v.m[13], v.m[14]], b: g.at, turn: g.turn, twist: g.twist, error: g.error, n: g.n, long, vague, strong, way: this.way }); if (pool.looks.length > 8) pool.looks.shift()
    return true
  }

  agree(pool) {
    const all = pool.looks, now = all.at(-1); if (!now || all.length < 2) return null
    const mid = x => [...x].sort((p, q) => p - q)[x.length >> 1]; // The newest look leads: earlier ones count only if they do not contradict it, and the less the further the phone has gone since, because the engine creeps.
    let use = all.filter(l => Math.abs(wrap(l.turn - now.turn)) < .05 && (l.vague > 1 || now.vague > 1 || Math.abs(l.long - now.long) < Math.max(.09, 3 * l.vague))), s, r; if (use.length < 2) return null
    for (let round = 0; round < 3; round++) {
      s = { a: now.a, b: [...now.b], turn: mid(use.map(l => l.turn)), size: 1 }; let ls = mid(use.map(l => l.vague < 1 ? l.long : 0))
      for (let go = 0; go < 4; go++) {
        const A = new Float64Array(25), b = new Float64Array(5); s.size = Math.exp(ls); const add = (J, e, w) => { for (let p = 0; p < 5; p++) { b[p] += w * J[p] * e; for (let q = 0; q < 5; q++) A[p * 5 + q] += w * J[p] * J[q] } }
        add([0, 0, 0, 0, 1], -ls, 1 / .15 ** 2)
        for (const l of use) { const p = put(s, ...l.a), w = 1 / (l.error ** 2 + .012 ** 2 + (.03 * (now.way - l.way)) ** 2), x = p[0] - s.b[0], y = p[1] - s.b[1], z = p[2] - s.b[2]; add([1, 0, 0, z, x], l.b[0] - p[0], w); add([0, 1, 0, 0, y], l.b[1] - p[1], w); add([0, 0, 1, -x, z], l.b[2] - p[2], w); add([0, 0, 0, 1, 0], wrap(l.turn - s.turn), 1 / (l.twist ** 2 + .006 ** 2)); if (l.vague < 1) add([0, 0, 0, 0, 1], l.long - ls, 1 / l.vague ** 2) }
        r = solve(A, b, 5); if (!r) return null; s.b[0] += r.x[0]; s.b[1] += r.x[1]; s.b[2] += r.x[2]; s.turn += r.x[3]; ls += r.x[4]
      }
      s.size = Math.exp(ls); const ok = use.filter(l => { const p = put(s, ...l.a); return Math.hypot(p[0] - l.b[0], p[1] - l.b[1], p[2] - l.b[2]) < Math.max(.05, 2.5 * l.error) && Math.abs(wrap(l.turn - s.turn)) < .035 + 2 * l.twist && (l.vague > 1 || Math.abs(l.long - ls) < Math.max(.07, 3 * l.vague)) }); if (ok.length === use.length) break; use = ok; if (use.length < 2) return null
    }
    const good = use.filter(l => l.strong).length; if (!use.includes(now) || !good || good < 2 && use.length < 3) return null
    s.error = Math.sqrt(r.inv[0] + r.inv[12] + .01 ** 2); s.twist = Math.sqrt(r.inv[18]); s.vague = Math.sqrt(r.inv[24]); s.looks = use.length; s.good = good; s.points = use.reduce((a, l) => a + l.n, 0); return s
  }

  judge(v, pool) {
    const s = this.agree(pool); if (!s) return null
    const size = Math.abs(s.size - 1) > Math.max(.02, 2.5 * s.vague) ? s.size : 1, off = Math.hypot(s.b[0] - s.a[0], s.b[2] - s.a[2]), up = s.b[1] - s.a[1], some = this.linked ? Math.max(.04, 4 * s.error) : Math.max(.03, 2.5 * s.error)
    if (off < some && Math.abs(s.turn) < .025 && size === 1) { if (!this.linked) { const t = { ...s, size }; this.join(t); move(v, t); this.base += up; this.rise += up } this.good = this.way; return null }
    if (this.linked && (s.looks < 3 || s.good < 2)) return null
    return { from: [s.a[0], s.a[2]], to: [s.b[0], s.b[2]], turn: s.turn, size, y: up, high: s.a[1], points: s.points, looks: s.looks, off, error: s.error, leaps: this.leaps }
  }

  mended(fix, leaps = null) {
    const s = plain(fix); if (!this.linked) this.join(s); else for (const u of this.truth.views) if (u.part === this.part && u.way > this.good) move(u, s, Math.min(1, (u.way - this.good) / Math.max(.01, this.way - this.good)))
    this.base = this.rise += fix.y - (fix.raised ?? 0); this.lift = this.metre = this.last = null; this.truth.looks = []; this.good = this.way; this.leaps = leaps
  }
  join(s) { for (const u of this.loose) { move(u, s); this.truth.views.push(u) } this.loose = []; this.linked = true; for (const l of this.lost) l.looks = []; this.truth.looks = []; this.thin() }
  moved(by, leaps = null) {
    const s = plain(by); for (const u of this.all) move(u, s); if (!this.linked) { this.away(this.truth.views); this.truth.views = this.loose; this.loose = []; this.linked = true }
    this.forget(); this.base = this.rise; this.lift = null; if (this.floor !== null) this.floor += by.y ?? 0; this.good = this.way; this.leaps = leaps
  }
  slid(by, leaps = null) { if (this.linked) return this.moved(by, leaps); const s = plain(by); for (const u of this.loose) move(u, s); this.forget(); this.base = this.rise; this.lift = null; this.leaps = leaps }
  grown(k) { const s = { a: [0, 0, 0], b: [0, 0, 0], turn: 0, size: k }; for (const u of this.all) move(u, s); this.forget(); this.base = this.rise *= k; this.lift = this.metre = null; if (this.floor !== null) this.floor *= k }
  forget() { this.truth.looks = []; for (const l of this.lost) l.looks = []; this.last = null }
  away(views) { if (views.length) this.lost.push({ views, looks: [] }); if (this.lost.length > 5) this.lost.splice(this.lost.reduce((w, l, i, a) => l.views.length < a[w].views.length ? i : w, 0), 1) }

  tear() {
    this.part++; this.base = this.rise; this.lift = null; this.forget(); this.good = this.way
    if (!this.truth.views.length) return; if (!this.linked) this.away(this.loose); this.loose = []; this.linked = false
  }
  keep(v) {
    const own = this.linked ? this.truth.views : this.loose, mine = own.filter(u => u.part === v.part); if (mine.some(u => dist(u.m, v.m) < .22 && apart(u.m, v.m) < .2)) return
    const by = mine.filter(u => { const d = dist(u.m, v.m); return d > .1 && d < 1.6 && apart(u.m, v.m) < .5 }).sort((p, q) => Math.abs(dist(p.m, v.m) - .4) + apart(p.m, v.m) - Math.abs(dist(q.m, v.m) - .4) - apart(q.m, v.m)).slice(0, 3); for (const u of by) measure(v, u)
    let n = 0; for (let i = 0; i < v.n; i++) if (v.r[i] > 0) n++; if (n < 25) return; own.push(v); this.thin()
  }
  thin() { const t = this.truth.views; while (t.length > MANY) { let worst = Infinity, who = t.length - 1; for (let i = 1; i < t.length; i++) for (let j = 0; j < i; j++) { const d = dist(t[i].m, t[j].m) + 1.2 * apart(t[i].m, t[j].m); if (d < worst) { worst = d; who = i } } t.splice(who, 1) } while (this.loose.length > MANY) this.loose.shift() }
}
