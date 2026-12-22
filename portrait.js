import { createRig } from './rig.js'
import { depthAt } from './relief.js'
import vertex from './body.vert?raw'
import fragment from './skin.frag?raw'

const size = 1254
function smooth(a, b, n) {
  const t = Math.max(0, Math.min(1, (n - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
function surface(x, y) {
  // Fix the neck silhouette to a continuous cylinder. Keep the pronounced
  // relief of the chin inside the jaw, away from both edges of the throat.
  const jaw = 525 + 134 * Math.exp(-(((x - 668) / 170) ** 2))
  const skull = 1 - smooth(jaw - 55, 825, y)
  const neck = 1 - smooth(525, 877, y)
  const ribs = smooth(620, 880, y) * (1 - smooth(1010, 1270, y))
  const chest = 145 - 157 * ((x - 647) / 630) ** 2
  const throat = 118 - 46 * Math.min(1, ((x - 640) / 177) ** 2)
  const body = chest + (throat - chest) * (1 - smooth(708, 895, y))
  // Limit foreshortening at the temples and keep both cheeks rounded.
  const dome = 145 - 88 * Math.min(1, ((x - 631) / 233) ** 2)
  const face = 0.76 * depthAt(x, y) + 0.24 * dome
  const z = body + (face - body) * (1 - smooth(jaw - 68, jaw + 96, y))
  return [x, y, z, skull, neck, ribs]
}
function mesh() {
  const vertices = [],
    indices = []
  const steps = 120
  for (let row = 0; row <= steps; row++) {
    for (let col = 0; col <= steps; col++) {
      vertices.push(...surface((col * size) / steps, (row * size) / steps))
      if (row === steps || col === steps) continue
      // Skip transparent tiles above the shoulder line. The extra
      // margin covers stray curls, the rim light and linear filtering.
      const bottom = ((row + 1) * size) / steps
      const width = Math.max(344, 152 + (bottom - 700) * 1.8)
      if (Math.abs(((col + 0.5) * size) / steps - 628) > width) continue
      const i = row * (steps + 1) + col,
        j = i + steps + 1
      indices.push(i, j, i + 1, i + 1, j, j + 1)
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) }
}

// Retain the original image as a layout anchor, accessible alternative and
// immediate fallback. There is no per-frame texture upload or camera access.
export function createPortrait(photo, onLoss, onRestore) {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: false,
  })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn(gl.getShaderInfoLog(shader))
      return null
    }
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const { vertices, indices } = mesh()
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
  for (const [attr, offset] of [
    ['position', 0],
    ['weights', 12],
  ]) {
    const loc = gl.getAttribLocation(program, attr)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 24, offset)
  }
  const turn = gl.getUniformLocation(program, 'turn')
  const rig = createRig()
  const bones = gl.getUniformLocation(program, 'bones[0]')
  const life = gl.getUniformLocation(program, 'life')
  const breeze = gl.getUniformLocation(program, 'breeze')
  const gaze = gl.getUniformLocation(program, 'gaze')
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo)
  canvas.className = 'portrait-motion'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.hidden = true
  photo.after(canvas)
  const hide = () => {
    photo.style.opacity = ''
    canvas.hidden = true
  }
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    hide()
    onLoss?.()
  })
  canvas.addEventListener('webglcontextrestored', () => {
    canvas.remove()
    onRestore?.()
  }, { once: true })
  return function render(pose, cssWidth = photo.clientWidth) {
    if (!pose || gl.isContextLost()) {
      hide()
      return
    }
    const width = Math.min(size, Math.round(cssWidth * Math.min(devicePixelRatio, 1.75)))
    if (canvas.width !== width || canvas.height !== width) {
      canvas.width = canvas.height = width
      gl.viewport(0, 0, width, width)
    }
    gl.uniformMatrix4fv(bones, false, rig(pose))
    gl.uniform2f(turn, pose.hx, pose.shoulders)
    gl.uniform3f(breeze, pose.time, pose.wind, pose.sway)
    gl.uniform2f(life, pose.breath, pose.blink)
    gl.uniform2f(gaze, pose.gx, pose.gy)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0)
    if (canvas.hidden) {
      canvas.hidden = false
      photo.style.opacity = '0'
    }
  }
}
