const LOOP = 6, REACH = [1.95, .75], PIVOT = -.014, SLIDE = [.27, .11]
const SNOW = '-333 -2346 846 2868 910 -1595 -2938 469 2679 580 -1670 -2674 900 3191 510 -984 719 632 4465 980 1521 -200 11 568 540 -453 -755 829 1862 510 -511 -148 2 2739 610 1565 -2901 119 737 510 -1526 -1258 814 757 730 27 -3134 130 4621 1030 -1046 1022 992 6270 940 -127 -2260 359 1794 440 2124 677 945 4639 540 245 -1788 799 5482 460 1900 -418 561 269 670 682 -582 48 4713 500 -1450 -3440 287 4749 840 1604 1339 515 5619 790 1038 1111 317 518 1090 -1350 -3082 4 5557 570 1025 -388 420 2750 640 767 896 163 887 990 1123 363 596 543 510 557 -3112 579 4756 690 -1788 -1105 201 4275 770 -1424 -1354 885 643 570 420 352 209 1157 670 458 528 43 6073 510 1958 -674 527 2232 990 -1317 -3321 950 50 890 841 -3478 330 5174 540 469 -928 449 1785 570 -322 -529 387 606 1000 1459 -2319 75 4355 1030 -356 -699 792 160 630 -2188 71 66 518 510 319 149 739 977 410 -1173 -2535 426 2002 470 -1479 -2556 327 2603 450 2008 -1546 489 2107 450 1140 180 818 4484 1080 119 1414 137 4530 900 1868 -1070 306 2864 440 156 556 631 4666 710 1178 -1913 669 811 850 1251 -2665 458 5510 870 216 -3387 530 633 810 -1992 -952 130 4933 1040 -1763 -840 843 5589 590 -151 -3370 173 2165 870 -206 1007 295 5012 1030 -1256 -2372 683 6129 960', SPARKS = '284 3553 856 168 250 1 226 -164 984 135 230 0 787 2184 911 59 260 1 48 4316 935 159 120 1 935 2049 911 126 260 1 771 12 948 169 180 1 317 -229 1050 84 170 1 769 280 1043 96 200 1 368 91 1006 104 140 1 532 4186 1066 105 230 1 614 -76 883 162 190 0 624 3414 930 164 250 1 229 2194 953 148 130 1 299 4053 949 67 240 1 109 4272 1092 94 210 1 807 156 1015 77 180 1 116 4500 946 86 240 1 423 -407 948 53 150 1 944 -493 927 130 220 0 732 2289 932 118 200 1 792 106 906 86 150 1 13 2138 960 160 140 1 720 4524 1101 94 170 0 200 88 996 168 170 0 17 4193 1007 158 240 1 731 4489 1064 60 170 0 180 524 916 60 180 1 167 4630 962 93 260 1 406 2191 1060 63 200 0 603 4151 1102 87 190 0 978 3645 1086 110 150 1 978 398 951 65 240 1 775 2700 995 82 170 1 257 1945 1022 148 230 1 723 1799 883 54 160 0 158 64 920 140 160 0 45 1881 1114 85 170 1 930 -385 1109 66 140 0 594 1987 984 177 130 1 907 1712 988 70 140 1 604 -178 906 56 180 1 921 4447 1006 136 240 1 213 409 994 132 140 1 141 1828 881 89 230 1 115 -158 855 176 190 0 534 178 884 106 150 1 76 4435 975 161 240 1 247 -122 851 128 200 1 238 1963 925 69 200 1 630 4520 1053 57 190 1 625 4021 926 104 170 1 70 10 936 128 170 1 293 1734 878 134 150 1 307 2432 1042 160 160 0 500 4040 1108 92 130 0 332 4185 947 93 190 1 579 3 1036 162 250 0 16 4169 971 66 170 1 106 2270 886 173 200 0 73 4224 885 124 130 1 853 2040 1008 118 190 0 598 -139 1010 157 250 1 639 2286 990 161 140 1 936 4191 860 160 230 0 318 2353 1049 89 240 1 877 2563 908 95 140 1 442 2190 979 144 150 0 31 1735 867 133 240 1 64 2525 985 150 150 0 163 1601 899 107 200 1 874 2282 999 60 170 0 526 4106 995 92 130 0 585 1951 950 156 190 1 827 2275 1024 125 200 1 404 400 922 119 130 0 852 434 1100 113 160 1 352 99 1042 162 160 0 697 4413 1112 152 200 1 576 1638 1026 171 180 1 484 4256 948 151 210 1 842 4523 1004 90 170 1 547 -352 1081 142 250 1 33 4062 903 100 160 0 409 174 1089 105 200 1'
const SHEET = [2160, 1712], FILM = [1920, 1728], FRONT = [-1.22573, -1.8512, 1.19546, 1.26608], RINGS = [-.60025, -.80202, .59773, .39849], DIAL = [-.72131, -.92055, .71963, .51871], NIGHT = [-2.3335, -2.5, 2.3335, 2.5], ALL = [-28 / 15, -2, 28 / 15, 2]
const at = ([W, H], [x, y, w, h], [l, b, r, t]) => `vec4(${[w / (r - l) / W, -h / (t - b) / H, (x - l / (r - l) * w) / W, (y + t / (t - b) * h) / H].map(v => v.toFixed(7))})`
const PLACES = `const vec4 NIGHT = ${at(SHEET, [0, 0, 1488, 1594], NIGHT)}, FAR = ${at(SHEET, [1840, 656, 304, 320], NIGHT)}, WHIRL = ${at(SHEET, [1504, 0, 640, 640], DIAL)}, BRIGHT = ${at(SHEET, [1504, 656, 320, 320], DIAL)}, RELIEF = ${at(SHEET, [1504, 992, 480, 618], FRONT)},
  MACHINE = ${at(FILM, [0, 0, 960, 1236], FRONT)}, OUTLINE = ${at(FILM, [960, 0, 960, 1236], FRONT)}, RINGS = ${at(FILM, [0, 1248, 475, 476], RINGS)}, ROUND = ${at(FILM, [480, 1248, 475, 476], RINGS)}, SPILL = ${at(FILM, [960, 1248, 448, 480], ALL)};
`
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uSheet, uFilm; uniform vec2 uEye, uSize, uSlide; uniform float uTime, uClock, uPivot, uPart;
const float TAU = 6.2831853, FROM = 8.2; const vec2 AXIS = vec2(0., -.2);
${PLACES}`
const CORNER = HEAD + `uniform vec4 uBox; out vec2 vP; flat out vec2 vGrey;
void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vP = mix(uBox.xy, uBox.zw, c); vGrey = vec2(textureLod(uFilm, vec2(1456., 1280.) / vec2(${FILM}), 0.).g, textureLod(uFilm, vec2(1456., 1360.) / vec2(${FILM}), 0.).g); if (vGrey.y - vGrey.x < .5) vGrey = vec2(0., 1.); gl_Position = vec4((vP + uSlide) / uSize * 2., 0., 1.); }`
const COLOUR = `flat in vec2 vGrey; out vec4 o;
vec3 sheet(vec4 a, vec2 p) { return textureLod(uSheet, p * a.xy + a.zw, 0.).rgb; }
vec3 film(vec4 a, vec2 p) { return clamp((textureLod(uFilm, p * a.xy + a.zw, 0.).rgb - vGrey.x) / (vGrey.y - vGrey.x), 0., 1.); }
vec4 finish(vec3 c, float a, vec2 p) { vec3 b = film(SPILL, clamp(p, vec2(-1.85, -1.985), vec2(1.85, 1.985))); b *= b; c = c * (1. - b) + b * a; return vec4(mix(vec3(dot(c, vec3(.299, .587, .114))), c, 1.22), a); }
`
const night = HEAD + `in vec2 vP; ` + COLOUR + `
void main() { vec2 u = vP; for (int i = 0; i < 5; i++) u = clamp(vP - uEye * (sheet(FAR, u).g * .64 - .32 - uPivot), vec2(-2.32, -2.36), vec2(2.32, 2.48)); o = finish(sheet(NIGHT, u), 1., vP); }`
const tunnel = HEAD + `in vec2 vP; ` + COLOUR + `
float blur(float y) { return .0778 * abs(y + .0976) / (FROM + y); }
vec3 wall(vec2 q, float y) { return sheet(vec4(1024. / ${SHEET[0]}., 96. / ${SHEET[1]}., 8. / ${SHEET[0]}., 1610. / ${SHEET[1]}.), vec2(fract(atan(q.x, q.y) / TAU), clamp(y - .05, .006, .994))); }
void main() {
  vec2 d = vP - uEye * (1. - uPivot), e = uEye - AXIS, m = e + 1.0061 * d; if (dot(m, m) > .4356) discard;          // the place at depth s is e + s * d
  const float a = .28375, b = .369, END = 1.12805; float A = dot(d, d) - b * b, B = dot(e, d) - a * b, C = dot(e, e) - a * a, D = sqrt(max(B * B - A * C, 0.)), s = B < 0. ? (D - B) / A : -C / (B + D); if (s < 0.) s = 9.;
  float kick = exp(-pow((uClock - .765) / .045, 2.)); vec3 c; vec2 q;
  if (s > END) { q = e + END * d; float t = -uClock * TAU * 2. / 3.; q = vec2(q.x * cos(t) - q.y * sin(t), q.x * sin(t) + q.y * cos(t)); q = (q + AXIS) / END; c = mix(sheet(WHIRL, q), sheet(BRIGHT, q), kick); }
  else { q = e + s * d; float y = FROM * (s - 1.), k = min(1., dot(q, d) / length(q) / 2.05); c = wall(q, y < .36 ? .36 - (.36 - y) * k : y < .68 ? max(.465, .68 - (.68 - y) * k) : max(.856, 1.05 - (1.05 - y) * k)) * (1. + .5 * kick); }
  for (int k = 1; k >= 0; k--) { float y = k == 1 ? .68 : .36, z = 1. + y / FROM, f = blur(y); q = e + z * d; float R = length(q); if (z < s && R > .65 - f) c = mix(c, wall(q, k == 1 ? .68 + .159 * min(1., (.683 - R) / .033) : .36 + .092 * min(1., (.669 - R) / .019)), smoothstep(.65 - f, .65 + f, R)); }
  for (int k = 4; k >= 0; k--) {
    float g = float(k), w = (k & 1) == 0 ? 1. : -1., t = w * uTime * TAU + g * 1.9, l = radians(9. + 7.5 * g), far = .17 + .15 * g, r = .56 - .085 * g; vec3 n = vec3(-sin(t) * sin(l), cos(l), cos(t) * sin(l));
    float z = ((FROM + far) * n.y - dot(e, n.xz)) / (dot(d, n.xz) + FROM * n.y); q = e + z * d; float R = length(vec3(q.x, FROM * (z - 1.) - far, q.y));
    if (R > r - .067 - .0015 * g && R < r + .020 + .0015 * g) { vec2 u = vP - uEye * (1. - 1. / z - uPivot); c = mix(c, film(RINGS, u), smoothstep(.04, .96, film(ROUND, u).g)); }
  }
  o = finish(c, 1., vP);
}`
const machine = HEAD + `in vec2 vP; ` + COLOUR + `
float relief(vec2 u) { return sheet(RELIEF, clamp(u, vec2(-1.222, -1.846), vec2(1.191, 1.262))).g * .12 - .06; }
float cover(vec2 u) { return u.x < -1.214 || u.x > 1.191 || u.y < -1.847 || u.y > 1.262 ? 0. : smoothstep(.04, .96, film(OUTLINE, u).g); }
void main() {
  const float N = 18., STEP = .108 / N; float q = -.052, l = -.052, r; vec2 u; for (float i = 0.; i <= N; i++) { if (relief(vP - uEye * (q - uPivot)) <= q) break; l = q; q += STEP; }
  for (int i = 0; i < 4; i++) { r = (l + q) * .5; if (relief(vP - uEye * (r - uPivot)) <= r) q = r; else l = r; }
  u = vP - uEye * (q - uPivot); float a = length(u - AXIS) < .5905 ? 0. : cover(u); vec3 c = film(MACHINE, u) * a;
  float h = -.0142; vec2 v = vP - uEye * (h - uPivot), hub = vec2(0., -.2028); h -= .0045 * (1. - smoothstep(.05, .075, length(v - hub))); v = vP - uEye * (h - uPivot); float b = length(v - AXIS) < .5905 ? cover(v) : 0.;
  c = film(MACHINE, v) * b + c * (1. - b); a = b + a * (1. - b); if (a < .004) discard; o = finish(c, a, vP);
}`
const LENS = `float blur(float y) { return .0778 * abs(y + .0976) / (FROM + y); }
vec2 seen(vec3 p) { float s = 1. + p.y / FROM; return vec2(p.x, p.z - .2) / s + uEye * (1. - 1. / s - uPivot); }
flat out vec2 vGrey; out vec2 vP; out vec4 vC; void greys() { vGrey = vec2(textureLod(uFilm, vec2(1456., 1280.) / vec2(${FILM}), 0.).g, textureLod(uFilm, vec2(1456., 1360.) / vec2(${FILM}), 0.).g); if (vGrey.y - vGrey.x < .5) vGrey = vec2(0., 1.); }
`
const spark = HEAD + `layout(location = 0) in vec4 aA; layout(location = 1) in vec2 aB; uniform float uPixel, uHead; flat out float vWarm; ` + LENS + `
vec3 way(float w) { float a = aA.y - w * 6.5, q = (.05 + .74 * pow(max(w, 0.), 1.15)) * aA.z; return vec3(sin(a) * q, .85 - 1.25 * w, cos(a) * q); }
void main() {
  greys(); float u = fract(aA.x + uClock), fade = min(1., min(u / .15, (1. - u) / .25)), v = u * .82, n = aA.w * min(1., u / .2); float thick, cross_, alpha; vec2 p, side; vec3 P;
  if (uHead > .5) { P = way(v + n); vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float r = .0050 * fade, f = blur(P.y), R = max(r, f) + min(r, f) * .5 + uPixel * .5; p = seen(P) + c * R * 1.15; vC = vec4(c * 1.15, min(1., r * r / (f * f + 1e-9)), R); if (u > 1.) p = vec2(9.); }
  else { float k = float(gl_VertexID >> 1) / 28., e = float(gl_VertexID & 1) * 2. - 1.; P = way(v + n * k); vec2 g = seen(way(v + n * k + .004)) - seen(way(v + n * k - .004)); float r = aB.x * fade * (.05 + .95 * k * k) / (1. + P.y / FROM), f = blur(P.y), R = max(sqrt(r * r + f * f * .6), uPixel * .62); p = seen(P) + normalize(vec2(-g.y, g.x) + 1e-9) * e * R * 1.5; vC = vec4(e * 1.5, 0., min(1., r / R), R); }
  if (fade < .02) p = vec2(9.); vC.w = P.y < -.03 ? 1. : 0.; if (vC.w != uPart && uHead > .5) p = vec2(9.); vP = p; gl_Position = vec4((p + uSlide) / uSize * 2., 0., 1.); vWarm = aB.y;
}`
const sparkle = HEAD + `in vec2 vP; in vec4 vC; flat in float vWarm; uniform float uHead; ` + COLOUR + `
void main() { if (uHead < .5 && (vC.w > .5) != (uPart > .5)) discard; float r = length(vC.xy), a = (1. - smoothstep(.55, uHead > .5 ? 1.1 : 1.5, r)) * pow(vC.z, .5); if (a < .004) discard; vec3 c = mix(vec3(.75, .82, .97), vec3(.94, .85, .79), max(vWarm, uHead)); o = finish(c * a, a, vP); }`
const flake = HEAD + `layout(location = 0) in vec4 aA; layout(location = 1) in vec2 aB; uniform float uPixel; ` + LENS + `
void main() {
  greys(); float s = aA.w, y = FROM * (s - 1.), r = aB.y / s, f = blur(y), R = max(r, f), e = min(r, f) + uPixel * .6; vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  vec2 p = vec2((aA.x + .05 * sin(uClock * TAU + aB.x)) / s, (fract((aA.z - uClock) / 3.) - .5) * 4.7) + uEye * (1. - 1. / s - uPivot) + c * (R + e); vC = vec4(c * (R + e) / R, e / R, min(1., r * r / (f * f + 1e-9))); vP = p; gl_Position = vec4((p + uSlide) / uSize * 2., 0., 1.);
}`
const snow = HEAD + `in vec2 vP; in vec4 vC; ` + COLOUR + `
void main() { float a = (1. - smoothstep(1. - vC.z, 1. + vC.z, length(vC.xy))) * vC.w * 3.05 / (1. + 3.1 * vC.w); if (a < .004) discard; o = finish(vec3(.80, .84, .90) * a, a, vP); }`

const still = { end() {}, sleep() {} }, rows = (s, n) => { const a = s.split(' ').map(Number), l = []; while (a.length) l.push(a.splice(0, n)); return l }
export async function deep(box, { signal, sway = 1 } = {}) {
  if (signal?.aborted) return still
  let now = { ...still, why: 'not begun' }, rest = false, over = false, tries = 0, since = 0, wait = 0, coming = false; const lost = []
  const stop = () => { over = true; plain(false); clearTimeout(wait); document.removeEventListener('visibilitychange', look); now.end() }
  const begin = async () => { if (over || coming || document.hidden) return; coming = true; wait = 0; const p = await one(box, { signal, sway, lost: again }); coming = false; now = p; if (over) return p.end(); if (rest) p.sleep(true); if (p.why) again(p.why); else plain(false) }
  let turning = null; const plain = yes => { if (yes === !!turning) return; if (yes) turning = box.animate?.([-1, 1].map(n => ({ transform: `perspective(700px) rotateY(${n * 7}deg) rotateX(${n * 1.5}deg) translateX(${n * -2}%) scale(1.16)` })), { duration: 4000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }) || null; else { turning.cancel(); turning = null } }
  const again = why => { if (over || wait) return; lost.push(why); const t = performance.now(); if (t - since > 60000) tries = 0; since = t; if (tries > 2) plain(true); if (tries < 6) wait = setTimeout(() => { wait = 0; begin() }, 300 * 2 ** tries++) }
  const look = () => { if (!document.hidden && !over && !coming && now.why) { clearTimeout(wait); wait = 0; tries = Math.min(tries, 3); begin() } }
  signal?.addEventListener('abort', stop, { once: true }); document.addEventListener('visibilitychange', look); await begin()
  return { end: stop, sleep(yes) { rest = yes; now.sleep(yes) }, look: (...a) => now.look(...a), facts: () => ({ ...now.facts?.(), why: now.why, lost, turning: !!turning }) }
}
async function one(box, { signal, sway, lost }) {
  const canvas = document.createElement('canvas'), v = document.createElement('video'), off = []; let gl, url, over = false, asleep = false, beat = 0, frame = 0, why, alive = false
  const on = (who, what, f) => { who.addEventListener(what, f, { passive: true }); off.push(() => who.removeEventListener(what, f)) }
  const end = () => {
    if (over) return; over = true; cancelAnimationFrame(beat); if (frame) v.cancelVideoFrameCallback?.(frame); off.forEach(f => f()); v.pause(); v.removeAttribute('src'); v.load(); v.remove(); if (url) URL.revokeObjectURL(url)
    canvas.remove(); gl?.getExtension('WEBGL_lose_context')?.loseContext(); canvas.width = canvas.height = 1
  }
  signal?.addEventListener('abort', end, { once: true })
  try {
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) { end(); return { ...still, why: 'no WebGL2' } }
    const picture = new Image(), first = new Image(); picture.src = 'deep-641f1dc6.jpg'; first.src = 'deep-still-5077c67d.jpg'; const film = fetch('deep-ae46fbe2.mp4', { signal }).then(r => { if (!r.ok) throw new Error('film ' + r.status); return r.arrayBuffer() }); film.catch(() => {})
    const ready = i => i.decode().catch(e => { if (!i.complete || !i.naturalWidth) throw e }); await Promise.all([ready(picture), ready(first)]); if (over || !box.isConnected) { end(); return still }

    const compile = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s }, program = (a, b) => { const p = gl.createProgram(), s = [compile(gl.VERTEX_SHADER, a), compile(gl.FRAGMENT_SHADER, b)]; s.forEach(x => gl.attachShader(p, x)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader: ' + s.map(x => gl.getShaderInfoLog(x)).join('') + gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n) } return { p, u } }
    const P = { night: program(CORNER, night), tunnel: program(CORNER, tunnel), machine: program(CORNER, machine), spark: program(spark, sparkle), flake: program(flake, snow) }
    const texture = (unit, source) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source) }
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); texture(0, picture); texture(1, first); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    const bunch = rows => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(rows.flat()), gl.STATIC_DRAW); for (const [i, n, o] of [[0, 4, 0], [1, 2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 24, o); gl.vertexAttribDivisor(i, 1) } return { a, n: rows.length } }
    const flakes = rows(SNOW, 5).flatMap(([x, y, z, w, r]) => [0, 1, 2].map(n => [x / 1e3, w / 1e3, z / 1e3 + n, 1 + y / 8200, w / 1e3, r / 1e5])), behind = bunch(flakes.filter(f => f[3] > 1)), before = bunch(flakes.filter(f => f[3] <= 1)), sparks = bunch(rows(SPARKS, 6).map(([t, a, w, l, h, c]) => [t / 1e3, a / 1e3, w / 1e3, l / 1e3, h / 1e5, c])), none = gl.createVertexArray()

    let size = [1, 1], pixel = 1, last = 0, clock = 0, time = 0, fresh = false, shown = false, began = 0, heard = false; const fit = () => { const { width: w, height: h } = box.getBoundingClientRect(); if (!w || !h) return; const k = Math.min(2, devicePixelRatio || 1), wide = Math.min(w, h * .94); canvas.style.width = wide + 'px'; canvas.style.left = (w - wide) / 2 + 'px'; canvas.width = Math.round(wide * k); canvas.height = Math.round(h * k); size = [4 * canvas.width / canvas.height, 4]; pixel = 4 / canvas.height; gl.viewport(0, 0, canvas.width, canvas.height); if (shown) draw() }
    canvas.style.cssText = 'position:absolute;inset:0 auto auto 0;height:100%;opacity:0;transition:opacity .7s;pointer-events:none'; v.style.cssText = 'position:absolute;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none'; v.muted = v.playsInline = v.loop = true; v.disablePictureInPicture = v.disableRemotePlayback = true; for (const a of ['muted', 'playsinline', 'loop', 'aria-hidden']) v.setAttribute(a, a === 'aria-hidden' ? 'true' : '')
    box.append(v, canvas)

    const eye = [0, 0], speed = [0, 0], pull = [0, 0]; let hold = null, idle = 0, calm = 1
    const down = (id, x, y) => { hold ||= { id, x, y, from: [...eye] } }, move = (id, x, y) => { if (hold?.id !== id) return; const k = 2.6 / Math.min(innerWidth, innerHeight), d = [-(x - hold.x) * k, (y - hold.y) * k * .7]; for (const i of [0, 1]) pull[i] = REACH[i] * Math.tanh((hold.from[i] + d[i]) / REACH[i]) }, free = id => { if (hold?.id === id) hold = null }
    on(window, 'touchstart', e => { const t = e.changedTouches[0]; pull[0] = eye[0]; pull[1] = eye[1]; down(t.identifier, t.clientX, t.clientY) }); on(window, 'touchmove', e => { for (const t of e.changedTouches) move(t.identifier, t.clientX, t.clientY) }); for (const n of ['touchend', 'touchcancel']) on(window, n, e => { for (const t of e.changedTouches) free(t.identifier) })
    on(window, 'pointerdown', e => { if (e.pointerType !== 'touch') { pull[0] = eye[0]; pull[1] = eye[1]; down('m', e.clientX, e.clientY) } }); on(window, 'pointermove', e => { if (e.pointerType !== 'touch') move('m', e.clientX, e.clientY) }); for (const n of ['pointerup', 'pointercancel', 'blur']) on(window, n, e => { if (e.pointerType !== 'touch') free('m') })
    const asks = [window.DeviceMotionEvent, window.DeviceOrientationEvent].filter(e => typeof e?.requestPermission === 'function'); let begged = !asks.length, asking = false, answer = begged ? 'not needed' : 'not asked'
    const beg = () => { if (begged || asking) return; asking = true; try { Promise.all(asks.map(e => e.requestPermission())).then(a => { asking = false; answer = a.join(); if (a.every(x => x === 'granted') && !over) { begged = true; listen() } }, () => { asking = false }) } catch { asking = false } }
    const slide = [0, 0], away = [0, 0], pace = [0, 0], up = [0, 0, 0], lean = [0, 0], quick = [0, 0], slow = [0, 0]; let refs = null, turned = 0, moved = 0, rests = 0, busy = 0
    const upright = (x, y) => { const a = (screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180; return [x * Math.cos(a) - y * Math.sin(a), y * Math.cos(a) + x * Math.sin(a)] }
    const turns = e => {
      if (e.beta == null || e.gamma == null) return; const now = performance.now(), dt = Math.min(.1, (now - turned) / 1000), [a, b, g] = [e.alpha || 0, e.beta, e.gamma].map(x => x * Math.PI / 360), [ca, sa, cb, sb, cg, sg] = [a, b, g].flatMap(x => [Math.cos(x), Math.sin(x)])
      const q = [cb * cg * ca - sb * sg * sa, sb * cg * ca - cb * sg * sa, cb * sg * ca + sb * cg * sa, cb * cg * sa + sb * sg * ca]; up[0] = -Math.cos(2 * b) * Math.sin(2 * g); up[1] = Math.sin(2 * b); up[2] = Math.cos(2 * b) * Math.cos(2 * g)
      if (!refs || now - turned > 1000) refs = [[...q], [...q]]; turned = now
      for (const [i, out, lasts] of [[0, quick, .9], [1, slow, 3]]) {
        let p = refs[i]; const w = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3], s = w < 0 ? -2 : 2, h = Math.acos(Math.min(1, Math.abs(w))); if (h > .6) { const m = Math.sin(.6) / Math.sin(h), n = Math.sin(h - .6) / Math.sin(h) * s / 2; p = p.map((x, j) => x * m + q[j] * n) }          // whoever turns right round pulls it along, 70 degrees behind
        const t = upright(s * (p[0] * q[1] - p[1] * q[0] - p[2] * q[3] + p[3] * q[2]), s * (p[0] * q[2] + p[1] * q[3] - p[2] * q[0] - p[3] * q[1])); out[0] = t[1]; out[1] = -t[0]          // turned to the left; tipped down
        const k = 1 - Math.exp(-dt / lasts); refs[i] = p.map((x, n) => x + (q[n] * s / 2 - x) * k); const l = Math.hypot(...refs[i]); refs[i] = refs[i].map(x => x / l)
      }
    }
    const moves = e => {
      const A = e.acceleration, G = e.accelerationIncludingGravity, now = performance.now(), dt = Math.min(.05, (now - moved) / 1000); if (A?.x == null || G?.x == null || !turned) return; moved = now
      const s = Math.sign((G.x - A.x) * up[0] + (G.y - A.y) * up[1] + (G.z - A.z) * up[2]), a = upright(A.x * s, A.y * s)
      for (const i of [0, 1]) { lean[i] += (Math.max(-.4, Math.min(.4, a[i])) - lean[i]) * (1 - Math.exp(-dt / 4)); a[i] -= lean[i] }          // what a sensor shows all the time is its own fault
      rests = Math.hypot(...a) < .2 ? rests + dt : 0          // a hand that has come to rest has no pace left, and one that brakes does not go back: without this the picture would swing past the middle
      for (const i of [0, 1]) { pace[i] = pace[i] * Math.exp(-dt / (rests > .2 ? .06 : pace[i] * away[i] < 0 ? .2 : 1.5)) + Math.sign(a[i]) * Math.max(0, Math.min(12, Math.abs(a[i])) - .12) * dt; away[i] = away[i] * Math.exp(-dt / 1.1) + pace[i] * dt }
    }
    const listen = () => { for (const [n, f] of [['deviceorientation', turns], ['devicemotion', moves]]) { window.removeEventListener(n, f); on(window, n, f) } }; listen()
    if (!begged) { beg(); for (const n of ['touchend', 'click']) on(document.getElementById('start') || box, n, beg) }          // on the page itself and not on the window: Safari makes no click of a tap that only the window listens for

    const wrap = x => x - Math.round(x)
    const step = now => {
      const dt = Math.min(.1, (now - last) / 1000 || .033); last = now; if (fresh) { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); fresh = false }
      clock += dt / LOOP; if (alive && !v.paused && v.readyState > 1) clock += wrap(time - clock) * Math.min(1, dt * 3); clock -= Math.floor(clock)
      idle += ((hold ? 0 : 1) - idle) * Math.min(1, dt * (hold ? 6 : .8)); const feels = performance.now() - turned < 1000 && turned > 0, s = (now - began) / 1000, k = sway * idle * Math.min(1, s / 1.5) * calm, rest = [1.4 * Math.sin(s * TAU / 7) * k, .4 * Math.sin(s * TAU / 5.3 + .4) * k]
      calm += ((feels && performance.now() < busy ? .25 : 1) - calm) * Math.min(1, dt * 1.5)          // while the hand moves the phone, the hand leads
      if (feels && Math.abs(quick[0]) + Math.abs(quick[1]) > .04 || Math.abs(pace[0]) + Math.abs(pace[1]) > .03) busy = performance.now() + 500
      if (performance.now() - moved > 200) away[0] = away[1] = pace[0] = pace[1] = 0
      for (const i of [0, 1]) {
        const tilt = feels ? REACH[i] * Math.tanh(away[i] * 14 - slow[i] * 2.8 * Math.exp(-((away[i] / .05) ** 2))) : 0, goal = hold ? pull[i] : Math.max(-REACH[i], Math.min(REACH[i], rest[i] + tilt)), w = hold ? 17 : feels ? 8 : 2.6; for (let n = 0; n < 4; n++) { const h = dt / 4; speed[i] += (w * w * (goal - eye[i]) - 2 * w * (hold ? 1 : .82) * speed[i]) * h; eye[i] += speed[i] * h }
        const most = i ? SLIDE[1] : Math.min(SLIDE[0], Math.max(.06, 1.6 - size[0] / 2)); slide[i] += ((feels && !hold ? most * Math.tanh(quick[i] * 3 - away[i] * 14) : 0) - eye[i] * .05 - slide[i]) * (1 - Math.exp(-dt / .05)); if (i) slide[1] = Math.min(.07, slide[1])          // above the crown stands the name
      }
    }
    let draws = 0; const TAU = 2 * Math.PI, draw = () => {
      draws++
      const use = ({ p, u }, part = 0) => { gl.useProgram(p); gl.uniform1i(u.uSheet, 0); gl.uniform1i(u.uFilm, 1); gl.uniform2f(u.uEye, eye[0], eye[1]); gl.uniform2f(u.uSize, size[0], size[1]); gl.uniform2f(u.uSlide, slide[0], slide[1]); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uClock, clock); gl.uniform1f(u.uPivot, PIVOT); gl.uniform1f(u.uPart, part); gl.uniform1f(u.uPixel, pixel); return u }
      const box_ = (p, l, b, r, t) => { const u = use(p); gl.bindVertexArray(none); gl.uniform4f(u.uBox, Math.max(l, -size[0] / 2 - slide[0]), Math.max(b, -2 - slide[1]), Math.min(r, size[0] / 2 - slide[0]), Math.min(t, 2 - slide[1])); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
      const some = (g, n) => { gl.bindVertexArray(g.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, n, g.n) }, fly = part => { const u = use(P.spark, part); gl.uniform1f(u.uHead, 0); some(sparks, 58); gl.uniform1f(u.uHead, 1); some(sparks, 4) }
      box_(P.night, -9, -9, 9, 9); use(P.flake); some(behind, 4); box_(P.tunnel, -.72, -.92, .72, .52); fly(0); box_(P.machine, -1.32, -1.95, 1.29, 1.36); fly(1); use(P.flake); some(before, 4)
    }
    const awake = () => !over && !asleep && !document.hidden, go = () => { if (awake() && v.src) v.play().catch(() => {}) }
    const show = now => { if (awake() && !gl.isContextLost()) try { if (!began) began = now; step(now); draw(); if (!shown) { shown = true; canvas.style.opacity = 1 } } catch (e) { why = e.message; end() } }
    const watch = (now, m) => { if (over) return; heard = alive = true; time = m.mediaTime / LOOP % 1; fresh = true; show(performance.now()); if (!over) frame = v.requestVideoFrameCallback(watch) }
    let gap = 16, before_ = 0, tired = false; const lively = now => { if (tired || now > busy) return false; if (gap > 22) tired = true; return !tired }
    const gone = () => { if (over) return; why = 'graphics lost'; end(); lost(why) }
    const turn = now => {
      if (over) return; if (gl.isContextLost()) return gone(); gap += (Math.min(60, now - before_) - gap) * .1; before_ = now; beat = requestAnimationFrame(turn); const own = !v.requestVideoFrameCallback || !heard && v.currentTime > .8          // a browser that does not tell when a picture has come
      const plays = v.readyState > 1 && !v.paused
      if (now - last > (own && plays ? 31 : lively(now) ? 14 : plays ? 50 : 31)) { if (own && plays) { alive = fresh = true; time = v.currentTime / LOOP % 1 } show(now) }
    }
    if (v.requestVideoFrameCallback) frame = v.requestVideoFrameCallback(watch); on(canvas, 'webglcontextlost', gone); on(document, 'visibilitychange', go); on(window, 'pointerdown', go); on(window, 'touchend', go)          // a phone that saves its battery waits for a touch
    fit(); on(window, 'resize', fit); beat = requestAnimationFrame(turn)
    const rolls = film.then(f => { if (over) return; v.src = url = URL.createObjectURL(new Blob([f], { type: 'video/mp4' })); go() }).catch(() => {})          // without the film the rest moves all the same
    const look = async (x, y, t = time, sx = -x * .05, sy = -y * .05) => { await rolls; asleep = true; v.pause(); hold = null; await new Promise(k => { v.addEventListener('seeked', k, { once: true }); v.currentTime = t * LOOP + .004 }); time = clock = t; eye[0] = x; eye[1] = y; slide[0] = sx; slide[1] = sy; speed[0] = speed[1] = 0; canvas.style.transition = 'none'; canvas.style.opacity = 1; gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); draw() }
    return { end, get why() { return why }, sleep(yes) { asleep = yes; if (yes) v.pause(); else go() }, look, facts: () => ({ eye: [...eye], slide: [...slide], away: [...away], clock, time, shown, draws, alive, plays: !v.paused, answer, feels: performance.now() - turned < 1000 && turned > 0 }) }
  } catch (e) { end(); return { ...still, why: e?.message || String(e) } }
}
