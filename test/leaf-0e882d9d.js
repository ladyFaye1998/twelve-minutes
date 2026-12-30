const HEAD = '#version 300 es\nprecision highp float;\n', THICK = .05          // as Ajar.THICK in the core
const TALL = 288
const PHOTO_VS = HEAD + `uniform mat4 uAt,uSeen; uniform vec2 uHalf; out vec4 c; void main(){ vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)); c=uSeen*(uAt*vec4((q.x*2.-1.)*uHalf.x,q.y*uHalf.y*2.,0.,1.)); gl_Position=vec4(q*2.-1.,0.,1.); }`
const PHOTO_FS = HEAD + `uniform sampler2D uTex; in vec4 c; out vec4 o; void main(){ o=vec4(texture(uTex,c.xy/c.w*.5+.5).rgb,1.); }`
const VS = HEAD + `uniform mat4 uAt,uSeen; uniform vec4 uLeaf; uniform vec2 uCut; out vec2 t; out float vSide,vN; out vec2 vQ;
void main(){ int f=gl_VertexID/6,k=gl_VertexID%6; vec2 q=k==0?vec2(0.):k==1||k==3?vec2(1.,0.):k==2||k==5?vec2(0.,1.):vec2(1.); vec3 p,n;
  if(f==0){ p=vec3(q,0.); n=vec3(0.,0.,1.); } else if(f==1){ p=vec3(q,-1.); n=vec3(0.,0.,-1.); } else if(f==2||f==3){ p=vec3(float(f-2),q.y,-q.x); n=vec3(f==2?-1.:1.,0.,0.); } else { p=vec3(q.x,float(f-4),-q.y); n=vec3(0.,f==4?-1.:1.,0.); }
  float h=uLeaf.z,s=sin(uLeaf.w),c=cos(uLeaf.w); vec3 d=vec3(h*c,0.,s),o=vec3(-h*s,0.,c);          // along the leaf from the hinge, and out of its face
  vec3 at=vec3(-h*uLeaf.x*.5,p.y*uLeaf.y,0.)+d*p.x*uLeaf.x+o*p.z*${THICK};
  float u=h>0.?p.x:1.-p.x; t=vec2(clamp(u,.012,.988),mix(uCut.x,uCut.y,clamp(p.y,.006,.994))); vSide=float(f==0?0:f==1?1:2); vQ=vec2(p.x,p.y); vec3 w=d*n.x+vec3(0.,n.y,0.)+o*n.z; vN=w.z; gl_Position=uSeen*(uAt*vec4(at,1.)); }`
const FS = HEAD + `uniform sampler2D uTex; uniform vec4 uLight; uniform float uShown,uAngle; in vec2 t,vQ; in float vSide,vN; out vec4 o;
void main(){ vec3 c=texture(uTex,t).rgb; float a=sin(min(uAngle,1.57));
  if(vSide<.5) c*=mix(1.,.80,a); else if(vSide<1.5){ vec2 e=min(vQ,1.-vQ); c=uLight.rgb*vec3(.93,.96,.97)*(.55+.45*a)*mix(.62,1.,smoothstep(.0,.03,min(e.x,e.y))); } else c*=mix(.62,.80,a);
  o=vec4(c,uShown); }`
const POOL_VS = HEAD + `uniform mat4 uAt,uSeen; uniform vec4 uLeaf; uniform float uDown; out vec2 p; void main(){ vec2 q=vec2(float(gl_VertexID&1)*2.-1.,float(gl_VertexID>>1)); p=vec2(q.x*(uLeaf.x*.5+q.y*.8),q.y*1.5); gl_Position=uSeen*(uAt*vec4(p.x,uDown+.004,p.y,1.)); }`
const POOL_FS = HEAD + `uniform vec4 uLeaf; in vec2 p; out vec4 o; void main(){ float h=uLeaf.x*.5,x=p.x*uLeaf.z,open=sin(min(uLeaf.w,1.57)); float shut=smoothstep(-.05,.22,(x+h)*sin(uLeaf.w)-p.y*cos(uLeaf.w));
  float a=exp(-p.y*1.7)*smoothstep(h+p.y*.75,h*.4,abs(p.x))*smoothstep(0.,.05,p.y)*open*mix(1.,shut,step(uLeaf.w,1.57)); o=vec4(.86,.95,1.,.30*a); }`

export class Leaf {
  constructor(gl, link) {
    this.gl = gl; this.photo = link(PHOTO_VS, PHOTO_FS); this.door = link(VS, FS); this.pool = link(POOL_VS, POOL_FS); this.none = gl.createVertexArray(); this.score = { l: 0, r: 0, cut: new Float32Array(TALL), n: 0 }
    const pad = (w, h, levels) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h } }
    const was = gl.getParameter(gl.FRAMEBUFFER_BINDING); this.big = pad(512, 1024, 11); this.small = pad(64, TALL, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, was)
  }

  photograph(picture, { view, proj }, { at, wide, high }) {
    const seen = mul(proj, view); for (const x of [-.5, .5]) for (const y of [0, 1]) { const c = dot4(seen, dot4(at, [x * wide, y * high, 0, 1])); if (c[3] < .1 || Math.abs(c[0]) > c[3] * .995 || Math.abs(c[1]) > c[3] * .995) return null }
    const gl = this.gl, was = gl.getParameter(gl.FRAMEBUFFER_BINDING), port = gl.getParameter(gl.VIEWPORT), u = this.photo.at; gl.useProgram(this.photo.p); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.colorMask(true, true, true, true); gl.bindVertexArray(this.none)
    gl.uniformMatrix4fv(u.uAt, false, at); gl.uniformMatrix4fv(u.uSeen, false, seen); gl.uniform2f(u.uHalf, wide / 2, high / 2); gl.uniform1i(u.uTex, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, picture)
    for (const p of [this.big, this.small]) { gl.bindFramebuffer(gl.FRAMEBUFFER, p.f); gl.viewport(0, 0, p.w, p.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    const px = new Uint8Array(64 * TALL * 4); gl.readPixels(0, 0, 64, TALL, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindTexture(gl.TEXTURE_2D, this.big.t); gl.generateMipmap(gl.TEXTURE_2D)
    gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, was); gl.viewport(...port); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); return this.judge(px)
  }
  judge(px) {
    const s = this.score, g = (x, y) => px[(y * 64 + x) * 4] * .3 + px[(y * 64 + x) * 4 + 1] * .59 + px[(y * 64 + x) * 4 + 2] * .11; let l = 0, r = 0
    for (let y = 42; y < 246; y += 2) for (let x = 4; x < 14; x++) { l += Math.max(0, Math.abs(g(x + 1, y) - g(x - 1, y)) - 5); r += Math.max(0, Math.abs(g(63 - x - 1, y) - g(63 - x + 1, y)) - 5) }
    s.l = s.l * .8 + l; s.r = s.r * .8 + r; s.n++
    for (let y = 36; y < TALL - 36; y++) { let n = 0; for (let x = 3; x < 61; x++) { const dark = Math.min(g(x, y - 1), g(x, y), g(x, y + 1)); if (Math.min(g(x, y - 5), g(x, y + 5)) - dark > 7 || Math.abs(g(x, y - 5) - g(x, y + 5)) > 26) n++ } s.cut[y] = s.cut[y] * .8 + (n / 58) * .2 }
    let best = 0; for (let y = 36; y < TALL - 36; y++) if (s.cut[y] > s.cut[best]) best = y; const sure = s.cut[best] / (1 - .8 ** s.n) > .72, v = (best + .5) / TALL
    return { handle: s.r > s.l * 1.25 && s.r > 150 ? 1 : -1, from: sure && v < .5 ? v : 0, to: sure && v >= .5 ? v : 1, l: s.l | 0, r: s.r | 0, cut: +s.cut[best].toFixed(2), n: s.n }
  }

  draw(a, { view, proj }, light) {
    const gl = this.gl, seen = mul(proj, view), sum = [0, 1, 2].map(i => Math.min(1, Math.sqrt(Math.max(.05, light.sh[i] + light.sun[i] * .28)))), leaf = [a.wide, a.high, a.handle, a.angle]
    gl.bindVertexArray(this.none); gl.disable(gl.CULL_FACE)
    if (a.angle > .02) { const u = this.pool.at; gl.useProgram(this.pool.p); gl.uniformMatrix4fv(u.uAt, false, a.at); gl.uniformMatrix4fv(u.uSeen, false, seen); gl.uniform4fv(u.uLeaf, leaf); gl.uniform1f(u.uDown, -Math.min(a.at[13], .6)); gl.depthMask(false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true) }
    const u = this.door.at; gl.useProgram(this.door.p); gl.uniformMatrix4fv(u.uAt, false, a.at); gl.uniformMatrix4fv(u.uSeen, false, seen); gl.uniform4fv(u.uLeaf, leaf); gl.uniform2f(u.uCut, a.from, a.to); gl.uniform4f(u.uLight, ...sum, 1); gl.uniform1f(u.uShown, a.shown); gl.uniform1f(u.uAngle, a.angle)
    gl.uniform1i(u.uTex, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.big.t); gl.drawArrays(gl.TRIANGLES, 0, 36); gl.bindVertexArray(null)
  }
}
const dot4 = (m, p) => [0, 1, 2, 3].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i] * p[3])
const mul = (a, b) => { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) r[c * 4 + i] += a[k * 4 + i] * b[c * 4 + k]; return r }
