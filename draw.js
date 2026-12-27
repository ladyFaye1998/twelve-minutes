import { SCENE_VS, SCENE_FS, ACTOR_VS, ACTOR_FS } from './shaders.js'
const OCCLUDER = 0, LIT = 1, GLOW = 3
export const PLAIN = { dir: [.38, .80, .46], sun: [.90, .88, .85], sh: Float32Array.from({ length: 27 }, (_, i) => i < 3 ? [.59, .58, .57][i] : i < 6 ? .10 : 0) }

const few = t => { const at = []; for (let i = 0; i < t.length; i++) if (t[i]) at.push(i); return { at: Uint32Array.from(at), by: Float32Array.from(at, i => t[i]) } }
export class Draw {
  constructor(gl) {
    this.gl = gl; this.meshes = new Map(); this.people = new Map()
    this.scene = this.link(SCENE_VS, SCENE_FS); this.actor = this.link(ACTOR_VS, ACTOR_FS)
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

  async addPerson(id, m) {
    const gl = this.gl
    const pictures = await Promise.all(m.images.map(b => createImageBitmap(new Blob([b]), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })))
    const textures = pictures.map(b => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); b.close(); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t })
    const parts = m.parts.map((p, index) => {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, p.vertices, gl.STATIC_DRAW)
      const n = [3, 3, 2, 4, 4], stride = 64; n.reduce((o, c, k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, c, gl.FLOAT, false, stride, o); return o + c * 4 }, 0)
      let face = null, moved = null
      if (p.shapes.length) { moved = new Float32Array(p.vertices.length / 16 * 3); face = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, face); gl.bufferData(gl.ARRAY_BUFFER, moved, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 3, gl.FLOAT, false, 0, 0) }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(p.indices), gl.STATIC_DRAW); gl.bindVertexArray(null)
      return { ...p, shapes: p.shapes.map(few), vertices: null, index, vao, face, moved, last: new Float32Array(p.shapes.length), count: p.indices.length, indices: null }
    })
    this.people.set(id, { textures, parts })
  }

  frame(s, { view, proj, eye, size, light = PLAIN }) {
    const gl = this.gl; gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)       // the camera picture lies underneath
    const depth = s.useDepth && this.haveDepth ? 1 : 0
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.depth)
    const camera = ({ p, at }) => { gl.useProgram(p); gl.uniformMatrix4fv(at.uView, false, view); gl.uniformMatrix4fv(at.uProj, false, proj); gl.uniform3fv(at.uEye, eye); gl.uniform2fv(at.uSize, size); gl.uniform1i(at.uUseDepth, depth); gl.uniform1i(at.uDepth, 1); if (at.uBroken) gl.uniform4fv(at.uBroken, s.broken || [0, 0, 0, 0])
      gl.uniform2f(at.uUv0, 0, 1); gl.uniform2f(at.uUvX, 1, 0); gl.uniform2f(at.uUvY, 0, -1) }
    const u = this.scene.at; camera(this.scene); if (s.portal) { gl.uniform3fv(u.uPortalP, s.portal.point); gl.uniform3fv(u.uPortalN, s.portal.normal) }
    for (const d of s.draw) if (d.vertices) this.meshes.set(d.mesh, this.upload(d.vertices))
    for (let m = 0; m < 4; m++) {
      if ((m === LIT || m === GLOW) && s.actors.length) { gl.colorMask(true, true, true, true); camera(this.actor); this.actors(s.actors, light, m === GLOW); gl.useProgram(this.scene.p) }      // glass and lashes last, or the view through an opening would cover them
      const seen = m !== OCCLUDER; gl.colorMask(seen, seen, seen, seen); gl.depthMask(m !== GLOW); gl.uniform1i(u.uMat, m)
      for (const d of s.draw) if (d.material === m) { const g = this.meshes.get(d.mesh); gl.uniformMatrix4fv(u.uModel, false, d.model); gl.bindVertexArray(g.vao); gl.drawArrays(gl.TRIANGLES, 0, g.count) }
    }
    gl.bindVertexArray(null); gl.colorMask(true, true, true, true); gl.depthMask(true)
  }

  actors(list, light, clear) {
    const gl = this.gl, u = this.actor.at
    gl.uniform3fv(u.uSunDir, light.dir); gl.uniform3fv(u.uSun, light.sun); gl.uniform3fv(u.uSh, light.sh); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uGlowTex, 2)
    for (const a of list) {
      const who = this.people.get(a.id); if (!who) continue
      gl.depthMask(!clear); gl.uniformMatrix4fv(u.uModel, false, a.root); let skin = -2
      for (const p of who.parts) if (p.clear === clear) {
        if (p.skin < 0) { this.bones(a.world[p.node]); skin = -1 } else if (skin !== p.skin) { this.bones(a.palettes[p.skin]); skin = p.skin }
        if (p.face) this.shape(p, a.weights[p.index])
        gl.uniform4fv(u.uColor, p.color); gl.uniform2f(u.uFinish, p.rough, p.metal); gl.uniform3fv(u.uGlow, p.glow); gl.uniform2i(u.uHas, p.image >= 0 ? 1 : 0, p.glowImage >= 0 ? 1 : 0)
        if (p.image >= 0) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, who.textures[p.image]) }
        if (p.glowImage >= 0) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, who.textures[p.glowImage]) }
        gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_INT, 0)
      }
    }
    gl.bindVertexArray(null); gl.depthMask(true)
  }
  bones(m) { const n = m.length / 16, r = new Float32Array(n * 12); if (n > 60) throw new Error('too many bones: ' + n); for (let b = 0; b < n; b++) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r[b * 12 + i * 4 + j] = m[b * 16 + j * 4 + i]; this.gl.uniform4fv(this.actor.at.uBones, r) }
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
