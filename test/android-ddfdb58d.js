export const possible = async () => !!navigator.xr && await navigator.xr.isSessionSupported('immersive-ar').catch(() => false)

export async function start({ gl, overlay, onFrame, onEnd }) {
  const session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['local', 'camera-access', 'dom-overlay'], optionalFeatures: ['depth-sensing', 'plane-detection', 'anchors', 'light-estimation'], domOverlay: { root: overlay },
    depthSensing: { usagePreference: ['cpu-optimized'], dataFormatPreference: ['luminance-alpha', 'unsigned-short'], depthTypeRequest: ['raw', 'smooth'] } })
  await gl.makeXRCompatible(); const layer = new XRWebGLLayer(session, gl); await session.updateRenderState({ baseLayer: layer, depthNear: .05, depthFar: 30 })
  const room = await session.requestReferenceSpace('local'), camera = new XRWebGLBinding(session, gl), look = new Lens(gl), anchors = new Map()
  const probe = await session.requestLightProbe?.().catch(() => null), hasDepth = [...(session.enabledFeatures || [])].includes('depth-sensing')
  session.addEventListener('end', onEnd)
  const where = f => { const o = {}; for (const [id, a] of anchors) { const p = a && f.trackedAnchors?.has(a) && f.getPose(a.anchorSpace, room); if (p) o[id] = p.transform.matrix } return o }
  session.requestAnimationFrame(function step(now, f) {
    session.requestAnimationFrame(step); const pose = f.getViewerPose(room), view = pose?.views[0], port = view && layer.getViewport(view)
    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (!view) return onFrame({ now, ok: false })
    const p = view.projectionMatrix, m = view.transform.matrix, live = where(f); gl.viewport(port.x, port.y, port.width, port.height)
    onFrame({ now, xr: f, ok: !pose.emulatedPosition, camera: m, view: view.transform.inverse.matrix, proj: p, eye: [m[12], m[13], m[14]], size: [port.width, port.height], anchors: live, light: light(probe && f.getLightEstimate?.(probe)),
      depth: () => depth(f, view),
      paper: () => view.camera ? camera.getCameraImage(view.camera) : null,
      picture: () => { const c = view.camera; if (!c) return null; const w = 480, h = Math.round(w * c.height / c.width / 2) * 2, rgba = look.read(camera.getCameraImage(c), w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.viewport(port.x, port.y, port.width, port.height)
        return { rgba, w, h, k: lens(p, w, h), depth: depth(f, view), planes: planes(f), anchors: live } } })
  })
  function planes(f) { return [...(f.detectedPlanes || [])].flatMap(q => { const at = f.getPose(q.planeSpace, room)?.transform.matrix; if (!at || !q.polygon.length) return []
    const xs = q.polygon.map(v => v.x), zs = q.polygon.map(v => v.z), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs), x = (a + b) / 2, z = (c + d) / 2
    return [{ center: [0, 1, 2].map(i => at[12 + i] + at[i] * x + at[8 + i] * z), normal: [at[4], at[5], at[6]], halfX: (b - a) / 2, halfZ: (d - c) / 2, label: { wall: 'WALL', door: 'DOOR', window: 'WINDOW', floor: 'FLOOR' }[q.semanticLabel] || 'UNKNOWN' }] }) }
  return { hasDepth, end: () => session.end(),
    anchor: async (f, e) => { anchors.set(e.id, null); try { const a = await f.createAnchor(new XRRigidTransform({ x: e.at[0], y: e.at[1], z: e.at[2] }, { x: e.turn[0], y: e.turn[1], z: e.turn[2], w: e.turn[3] }), room); if (anchors.get(e.id) === null) anchors.set(e.id, a); else a.delete() } catch { anchors.delete(e.id) } },
    drop: id => { anchors.get(id)?.delete(); anchors.delete(id) } }
}

export const lens = (p, w, h) => [p[0] * w / 2, p[5] * h / 2, (1 - p[8]) * w / 2, (1 + p[9]) * h / 2]

function depth(f, view) {
  let d; try { d = f.getDepthInformation?.(view) } catch { return null } if (!d?.data) return null
  const w = 90, h = 160, raw = new Uint16Array(d.data), t = d.normDepthBufferFromNormView.matrix, metres = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x + .5) / w, v = (y + .5) / h, a = Math.floor((t[0] * u + t[4] * v + t[12]) * d.width), b = Math.floor((t[1] * u + t[5] * v + t[13]) * d.height); if (a >= 0 && b >= 0 && a < d.width && b < d.height) metres[y * w + x] = raw[b * d.width + a] * d.rawValueToMeters }
  return { w, h, metres, k: lens(d.projectionMatrix || view.projectionMatrix, w, h) }
}
const SH = [.282095, -.325735, .325735, -.325735, .273137, -.273137, .078848, -.273137, .136569]
function light(e) { if (!e) return undefined; const i = e.primaryLightIntensity, d = e.primaryLightDirection; return { dir: [d.x, d.y, d.z], sun: [i.x, i.y, i.z], sh: Float32Array.from(e.sphericalHarmonicsCoefficients, (v, k) => v * SH[k / 3 | 0]) } }

const VS = `#version 300 es
out vec2 t; void main(){ vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)); t=vec2(q.x,1.-q.y); gl_Position=vec4(q*2.-1.,0.,1.); }`
const FS = `#version 300 es
precision highp float; uniform sampler2D c; uniform vec2 d; in vec2 t; out vec4 o;
void main(){ o=vec4((texture(c,t-d).rgb+texture(c,t+d).rgb+texture(c,t+vec2(d.x,-d.y)).rgb+texture(c,t+vec2(-d.x,d.y)).rgb)*.25,1.); }`
export class Lens {
  constructor(gl) {
    this.gl = gl; this.p = gl.createProgram(); this.frame = gl.createFramebuffer(); this.small = gl.createTexture(); this.vao = gl.createVertexArray()
    for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(this.p, s) }
    gl.linkProgram(this.p); this.d = gl.getUniformLocation(this.p, 'd')
  }
  read(picture, w, h) {
    const gl = this.gl; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.small); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.small, 0) }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(this.p); gl.uniform2f(this.d, .25 / w, .25 / h)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, picture); gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null)
    const out = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, out); return out
  }
}
