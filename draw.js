import { SCENE_VS, SCENE_FS, ACTOR_VS, ACTOR_FS } from './shaders.js'
import { Leaf } from './leaf.js'
const FALL_VS = ACTOR_VS.replace('uniform mat4 uModel,uView,uProj;', 'uniform mat4 uModel; uniform vec4 uFloor; uniform vec3 uFall; out float vH;').replace('vec4 v=uView*m;', 'vH=max(m.y-uFloor.y,0.);').replace('vZ=-v.z;', 'vZ=0.;').replace('gl_Position=uProj*v;', 'gl_Position=vec4((m.xz-uFall.xz/uFall.y*vH-uFloor.xz)/uFloor.w,0.,1.);')
const FALL_FS = `#version 300 es
precision highp float; in float vH; out vec4 o; void main(){ o=vec4(exp(-vH*.55),exp(-vH*11.),0.,1.); }`
const FLAT_VS = `#version 300 es
out vec2 q; void main(){ q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(q*2.-1.,0.,1.); }`
const SOFT_FS = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform sampler2D uTex; uniform vec2 uStep;
void main(){ vec2 s=vec2(0.); float w=0.; for(int i=-7;i<=7;i++){ float t=float(i),g=exp(-t*t/18.); s+=g*vec2(texture(uTex,q+uStep*t*1.7).r,texture(uTex,q+uStep*t*.55).g); w+=g; } o=vec4(s/w,0.,1.); }`
const LAY_VS = `#version 300 es
uniform mat4 uView,uProj; uniform vec4 uFloor; out vec2 q; out vec3 vW; out float vZ; void main(){ vec2 a=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)); q=a; vW=vec3(uFloor.x+(a.x*2.-1.)*uFloor.w,uFloor.y+.006,uFloor.z+(a.y*2.-1.)*uFloor.w); vec4 v=uView*vec4(vW,1.); vZ=-v.z; gl_Position=uProj*v; }`
const LAY_FS = SCENE_FS.slice(0, SCENE_FS.indexOf('void main()')).replace('in vec3 vN,vW; in vec4 vC;', 'in vec3 vW; in vec2 q; uniform sampler2D uTex;') + `void main(){ vec2 d=texture(uTex,q).rg,e=smoothstep(vec2(0.),vec2(.12),q)*smoothstep(vec2(1.),vec2(.88),q); o=vec4(.05,.035,.045,min(.8,d.r*.46+d.g*.42)*e.x*e.y*visible(vZ)); }`
const SHADE = 320, OCCLUDER = 0, LIT = 1, GLOW = 3
export const PLAIN = { dir: [.38, .80, .46], sun: [.90, .88, .85], sh: Float32Array.from({ length: 27 }, (_, i) => i < 3 ? [.59, .58, .57][i] : i < 6 ? .10 : 0) }

const few = t => { const at = []; for (let i = 0; i < t.length; i++) if (t[i]) at.push(i); return { at: Uint32Array.from(at), by: Float32Array.from(at, i => t[i]) } }
export class Draw {
  constructor(gl) {
    this.gl = gl; this.meshes = new Map(); this.people = new Map(); this.astc = gl.getExtension('WEBGL_compressed_texture_astc')
    this.scene = this.link(SCENE_VS, SCENE_FS); this.actor = this.link(ACTOR_VS, ACTOR_FS)
    this.fall = this.link(FALL_VS, FALL_FS); this.soft = this.link(FLAT_VS, SOFT_FS); this.lay = this.link(LAY_VS, LAY_FS); this.none = gl.createVertexArray(); this.leaf = new Leaf(gl, (v, f) => this.link(v, f))
    this.pads = [0, 1].map(() => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, SHADE, SHADE); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f } })
    this.depth = gl.createTexture(); this.haveDepth = false
    gl.bindTexture(gl.TEXTURE_2D, this.depth)
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST)
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 1, 1, 0, gl.RG, gl.UNSIGNED_BYTE, new Uint8Array(2))
  }
  link(vs, fs) {
    const gl = this.gl, p = gl.createProgram()
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s)); gl.attachShader(p, s) }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Program: ' + gl.getProgramInfoLog(p))
    const at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); at[n] = gl.getUniformLocation(p, n) }
    return { p, at }
  }

  setDepth(d) {
    const gl = this.gl, b = new Uint8Array(d.w * d.h * 2)
    for (let i = 0; i < d.metres.length; i++) { const mm = Math.min(65535, d.metres[i] * 1000) | 0; b[i * 2] = mm & 255; b[i * 2 + 1] = mm >> 8 }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.depth); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, d.w, d.h, 0, gl.RG, gl.UNSIGNED_BYTE, b); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); this.haveDepth = true
  }

  addPerson(id, m, packed = null) { const turn = (this.queue || Promise.resolve()).then(() => this.unpack(id, m, packed)); this.queue = turn.catch(() => {}); return turn }
  drop(id) {
    const gl = this.gl, who = this.people.get(id); if (!who) return; this.people.delete(id); who.textures.forEach(t => gl.deleteTexture(t)); for (const p of who.parts) { gl.deleteVertexArray(p.vao); p.buffers.forEach(b => gl.deleteBuffer(b)) }
  }
  async unpack(id, m, packed) {
    const gl = this.gl
    const textures = packed ? this.ready(packed) : []; if (!packed) for (const i of m.images) { const b = await createImageBitmap(new Blob([i]), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); b.close(); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); textures.push(t) }
    const parts = m.parts.map((p, index) => {
      const vao = gl.createVertexArray(), buffers = [gl.createBuffer(), gl.createBuffer()]; gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]); gl.bufferData(gl.ARRAY_BUFFER, p.vertices, gl.STATIC_DRAW)
      const n = [3, 3, 2, 4, 4], stride = 64; n.reduce((o, c, k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, c, gl.FLOAT, false, stride, o); return o + c * 4 }, 0)
      let face = null, moved = null
      if (p.shapes.length) { moved = new Float32Array(p.vertices.length / 16 * 3); face = gl.createBuffer(); buffers.push(face); gl.bindBuffer(gl.ARRAY_BUFFER, face); gl.bufferData(gl.ARRAY_BUFFER, moved, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 3, gl.FLOAT, false, 0, 0) }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[1]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(p.indices), gl.STATIC_DRAW); gl.bindVertexArray(null)
      return { ...p, shapes: p.shapes.map(few), vertices: null, index, vao, buffers, face, moved, last: new Float32Array(p.shapes.length), count: p.indices.length, indices: null }
    })
    this.people.set(id, { textures, parts })
  }

  ready(t) {
    const gl = this.gl, v = new DataView(t.buffer, t.byteOffset, t.byteLength); if (v.getUint32(0, true) !== 0x31585442) throw new Error('damaged pictures'); const n = v.getUint32(4, true), num = k => v.getUint32(8 + k * 4, true), pics = Array.from({ length: n }, (_, k) => [0, 1, 2, 3].map(i => num(k * 4 + i)))
    let s = n * 4, at = 8 + (s + pics.reduce((a, p) => a + p[3], 0)) * 4
    return pics.map(([w, h, block, levels]) => {
      const x = gl.createTexture(), kind = block === 4 ? this.astc.COMPRESSED_RGBA_ASTC_4x4_KHR : this.astc.COMPRESSED_RGBA_ASTC_5x5_KHR; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, levels, kind, w, h)
      for (let l = 0; l < levels; l++) { const size = num(s++); gl.compressedTexSubImage2D(gl.TEXTURE_2D, l, 0, 0, Math.max(1, w >> l), Math.max(1, h >> l), kind, new Uint8Array(t.buffer, t.byteOffset + at, size)); at += size }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return x
    })
  }

  frame(s, { view, proj, eye, size, light = PLAIN }) {
    const gl = this.gl; gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)       // the camera picture lies underneath
    const depth = this.far = s.useDepth && this.haveDepth ? 1 : 0; this.gate = s.gate || null
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.depth)
    const camera = ({ p, at }) => { gl.useProgram(p); gl.uniformMatrix4fv(at.uView, false, view); gl.uniformMatrix4fv(at.uProj, false, proj); gl.uniform3fv(at.uEye, eye); gl.uniform2fv(at.uSize, size); gl.uniform1i(at.uUseDepth, depth); gl.uniform1i(at.uDepth, 1); if (at.uBroken) gl.uniform4fv(at.uBroken, s.broken || [0, 0, 0, 0])
      gl.uniform2f(at.uUv0, 0, 1); gl.uniform2f(at.uUvX, 1, 0); gl.uniform2f(at.uUvY, 0, -1) }
    const floor = this.shade(s.actors, light); const u = this.scene.at; camera(this.scene); if (s.portal) { gl.uniform3fv(u.uPortalP, s.portal.point); gl.uniform3fv(u.uPortalN, s.portal.normal) }
    for (const d of s.draw) if (d.vertices) this.meshes.set(d.mesh, this.upload(d.vertices))
    const j = s.ajar?.angle > .004 ? s.ajar : null; this.lamp = j ? [j.at[12] + j.at[8] * .12, j.at[13] + j.high * .62, j.at[14] + j.at[10] * .12, Math.min(1, j.angle / .7)] : [0, 0, 0, 0]
    for (let m = 0; m < 4; m++) {
      if (m === LIT && s.ajar) { gl.colorMask(true, true, true, true); gl.depthMask(true); this.leaf.draw(s.ajar, { view, proj }, light); gl.useProgram(this.scene.p) }
      if ((m === LIT || m === GLOW) && s.actors.length) { gl.colorMask(true, true, true, true); camera(this.actor); this.actors(s.actors, light, m === GLOW); gl.useProgram(this.scene.p) }      // glass and lashes last, or the view through an opening would cover them
      if (m === GLOW && floor) { camera(this.lay); gl.uniform4fv(this.lay.at.uFloor, floor); gl.uniform1i(this.lay.at.uTex, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.pads[0].t); gl.depthMask(false); gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.useProgram(this.scene.p) }
      const seen = m !== OCCLUDER; gl.colorMask(seen, seen, seen, seen); gl.depthMask(m !== GLOW); gl.uniform1i(u.uMat, m)
      for (const d of s.draw) if (d.material === m) { const g = this.meshes.get(d.mesh); gl.uniformMatrix4fv(u.uModel, false, d.model); gl.bindVertexArray(g.vao); gl.drawArrays(gl.TRIANGLES, 0, g.count) }
    }
    gl.bindVertexArray(null); gl.colorMask(true, true, true, true); gl.depthMask(true)
  }

  shade(list, light) {
    const gl = this.gl, on = list.filter(a => this.people.has(a.id) && !/^prop:(chambers|breach|minute|fridge)/.test(a.id)), men = on.filter(a => !a.id.startsWith('prop:')); if (!men.length) return null
    const xs = men.map(a => a.root[12]), zs = men.map(a => a.root[14]), lo = [Math.min(...xs), Math.min(...zs)], hi = [Math.max(...xs), Math.max(...zs)], d = light.dir[1] > .55 ? light.dir : [light.dir[0], .55, light.dir[2]], floor = [(lo[0] + hi[0]) / 2 - d[0] / d[1] * .8, Math.min(...men.map(a => a.root[13])), (lo[1] + hi[1]) / 2 - d[2] / d[1] * .8, Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 2 + 1.55]
    const was = gl.getParameter(gl.FRAMEBUFFER_BINDING), port = gl.getParameter(gl.VIEWPORT), u = this.fall.at; gl.useProgram(this.fall.p); gl.bindFramebuffer(gl.FRAMEBUFFER, this.pads[0].f); gl.viewport(0, 0, SHADE, SHADE); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.blendEquation(gl.MAX)
    gl.uniform4fv(u.uFloor, floor); gl.uniform3fv(u.uFall, d)
    for (const a of on) { gl.uniformMatrix4fv(u.uModel, false, a.root); let skin = -2; for (const p of this.people.get(a.id).parts) { if (p.clear || p.count < 1500) continue; if (p.skin < 0) { this.bones(a.world[p.node], u); skin = -1 } else if (skin !== p.skin) { this.bones(a.palettes[p.skin], u); skin = p.skin } gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_INT, 0) } }
    gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.useProgram(this.soft.p); gl.uniform1i(this.soft.at.uTex, 0); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(this.none)
    for (const [from, to, step] of [[0, 1, [1 / SHADE, 0]], [1, 0, [0, 1 / SHADE]]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.pads[to].f); gl.bindTexture(gl.TEXTURE_2D, this.pads[from].t); gl.uniform2fv(this.soft.at.uStep, step); gl.drawArrays(gl.TRIANGLES, 0, 3) }
    gl.enable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, was); gl.viewport(...port); return floor
  }
  actors(list, light, clear) {
    const gl = this.gl, u = this.actor.at
    gl.uniform3fv(u.uSunDir, light.dir); gl.uniform3fv(u.uSun, light.sun); gl.uniform3fv(u.uSh, light.sh); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uGlowTex, 2); const g = this.gate, m = g?.at; if (g) { gl.uniform3f(u.uGateX, m[0] * 2 / g.wide, m[1] * 2 / g.wide, m[2] * 2 / g.wide); gl.uniform3f(u.uGateZ, m[8], m[9], m[10]) }
    gl.uniform3f(u.uFilm, light.grain || 0, light.lift || 0, Math.random() * 97 | 0)
    for (const a of list) {
      const who = this.people.get(a.id); if (!who) continue
      gl.depthMask(!clear); gl.uniformMatrix4fv(u.uModel, false, a.root); const dx = g && a.root[12] - m[12], dz = g && a.root[14] - m[14], back = g && dx * m[8] + dz * m[10], deep = g && (a.id === 'prop:chambers' || !a.id.startsWith('prop:') && (back < -1.25 || back < -.2 && Math.abs(dx * m[0] + dz * m[2]) > g.wide / 2 + .1));          // beyond the wall beside the doorway is the chambers, not the stairs
      gl.uniform4f(u.uGate, m?.[12] || 0, m?.[13] || 0, m?.[14] || 0, deep ? g.high : 0); const inside = a.id.startsWith('prop:fridge'); gl.uniform4f(u.uLamp, ...(inside ? [0, 0, 0, 0] : this.lamp)); gl.uniform1i(u.uUseDepth, inside ? 0 : this.far);          // the phone still measures the shut door in front of it
      let skin = -2
      for (const p of who.parts) if (p.clear === clear) {
        if (p.skin < 0) { this.bones(a.world[p.node]); skin = -1 } else if (skin !== p.skin) { this.bones(a.palettes[p.skin]); skin = p.skin }
        if (p.face) this.shape(p, a.weights[p.index])
        gl.uniform4fv(u.uColor, p.color); gl.uniform2f(u.uFinish, p.rough, p.metal); const cloth = !a.id.startsWith('prop:') && p.image >= 0 && p.rough > .56; gl.uniform2f(u.uRich, cloth ? 1 : 0, cloth && a.id === 'tsar' ? 1 : 0); gl.uniform3fv(u.uGlow, p.glow); gl.uniform2i(u.uHas, p.image >= 0 ? 1 : 0, p.glowImage >= 0 ? 1 : 0)
        if (p.image >= 0) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, who.textures[p.image]) }
        if (p.glowImage >= 0) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, who.textures[p.glowImage]) }
        gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_INT, 0)
      }
    }
    gl.bindVertexArray(null); gl.depthMask(true)
  }
  bones(m, at = this.actor.at) { const n = m.length / 16, r = new Float32Array(n * 12); if (n > 60) throw new Error('too many bones: ' + n); for (let b = 0; b < n; b++) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r[b * 12 + i * 4 + j] = m[b * 16 + j * 4 + i]; this.gl.uniform4fv(at.uBones, r) }
  shape(p, w) {
    if (w.every((v, i) => Math.abs(v - p.last[i]) < .004)) return
    p.last = w; const d = p.moved; d.fill(0); for (let s = 0; s < w.length; s++) { const k = w[s]; if (k < .004) continue; const { at, by } = p.shapes[s]; for (let i = 0; i < at.length; i++) d[at[i]] += k * by[i] }
    const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, p.face); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d)
  }
  upload(v) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW)
    for (const [k, n, o] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 40, o) }
    gl.bindVertexArray(null); return { vao, count: v.length / 10 }
  }
}
