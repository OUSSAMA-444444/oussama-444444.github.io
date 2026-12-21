// Portrait dimensions are in the original image's pixel coordinates.
// Lift the visible surface into a shallow 3D mesh, with a neck joint and a
// separate shoulder joint. The texture at neutral pose matches the source.
const size = 1254
const steps = 104
const bump = (x, y) => Math.exp(-(x * x + y * y))
function smooth(a, b, value) {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function vertex(x, y) {
  const skull = Math.max(0, 1 - ((x - 608) / 296) ** 2 - ((y - 346) / 369) ** 2)
  const face = bump((x - 665) / 173, (y - 416) / 240)
  const nose = 48 * bump((x - 677) / 43, (y - 403) / 40) + 22 * bump((x - 661) / 31, (y - 353) / 68)
  const muzzle = 26 * bump((x - 676) / 109, (y - 491) / 56)
  const chin = 43 * bump((x - 682) / 99, (y - 608) / 60)
  const sockets = bump((x - 576) / 54, (y - 347) / 36) + bump((x - 743) / 52, (y - 337) / 36)
  const cheeks = bump((x - 554) / 78, (y - 411) / 62) + bump((x - 771) / 68, (y - 399) / 61)
  const ears = bump((x - 409) / 48, (y - 482) / 81) + bump((x - 850) / 31, (y - 450) / 78)
  const depth = 152 * skull + 52 * face + nose + muzzle + chin + 13 * cheeks - 13 * sockets - 27 * ears
  const jaw = 550 + 95 * bump((x - 666) / 169, 0)
  const headWeight = 1 - smooth(jaw - 24, 812, y)
  const shoulderWeight = smooth(580, 895, y) * (1 - smooth(910, 1225, y))
  return [x, y, depth, headWeight, shoulderWeight]
}
function mesh() {
  const vertices = [],
    indices = []
  for (let row = 0; row <= steps; row++) {
    for (let col = 0; col <= steps; col++) {
      vertices.push(...vertex((col * size) / steps, (row * size) / steps))
      if (row === steps || col === steps) continue
      const i = row * (steps + 1) + col,
        j = i + steps + 1
      indices.push(i, j, i + 1, i + 1, j, j + 1)
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) }
}
const vertexSource = `#version 300 es
in vec3 position;
in vec2 weights;
uniform vec3 pose;
out vec2 uv;
void main(){
  uv=position.xy/1254.;
  vec3 pivot=vec3(617.,455.,0.);
  vec3 p=position-pivot;
  float yaw=pose.x*.162, pitch=pose.y*.104, roll=pose.x*.038;
  float c=cos(yaw), s=sin(yaw);
  p.xz=mat2(c,-s,s,c)*p.xz;
  c=cos(pitch); s=sin(pitch);
  p.yz=mat2(c,-s,s,c)*p.yz;
  c=cos(roll); s=sin(roll);
  p.xy=mat2(c,s,-s,c)*p.xy;
  vec2 moved=p.xy+pivot.xy+vec2(pose.x*9.,pose.y*5.);
  vec2 screen=mix(position.xy,moved,weights.x);
  screen+=weights.y*vec2(6.*pose.z,pose.z*(position.x-627.)*.012);
  gl_Position=vec4(screen/627.*vec2(1.,-1.)+vec2(-1.,1.),-p.z/500.,1.);
}`
const fragmentSource = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D portrait;
uniform sampler2D eyes;
uniform vec4 eyeRect;
uniform float amount;
out vec4 color;
void main(){
  vec4 base=texture(portrait,uv);
  vec2 st=(uv-eyeRect.xy)/eyeRect.zw;
  if(all(greaterThan(st,vec2(0.))) && all(lessThan(st,vec2(1.)))){
    vec4 gaze=texture(eyes,st);
    base.rgb=mix(base.rgb,gaze.rgb,gaze.a*amount);
  }
  color=base;
}`

export function createPortrait(photo, eyeMap, bounds) {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: false })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ]) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null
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
  for (const [attr, width, offset] of [
    ['position', 3, 0],
    ['weights', 2, 12],
  ]) {
    const location = gl.getAttribLocation(program, attr)
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, width, gl.FLOAT, false, 20, offset)
  }
  const uniform = (name) => gl.getUniformLocation(program, name)
  const pose = uniform('pose'),
    amount = uniform('amount')
  gl.uniform4f(
    uniform('eyeRect'),
    bounds.left / size,
    bounds.top / size,
    bounds.width / size,
    bounds.height / size,
  )
  for (const [index, name, source] of [
    [0, 'portrait', photo],
    [1, 'eyes', eyeMap],
  ]) {
    gl.activeTexture(gl.TEXTURE0 + index)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.uniform1i(uniform(name), index)
  }
  canvas.className = 'portrait-motion'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.hidden = true
  photo.after(canvas)
  const hide = () => {
    photo.style.visibility = ''
    canvas.hidden = true
  }
  canvas.addEventListener('webglcontextlost', hide)
  return function render(x, y, shoulder, opacity) {
    if (!opacity || gl.isContextLost()) {
      hide()
      return
    }
    const width = Math.min(size, Math.round(photo.clientWidth * devicePixelRatio))
    if (canvas.width !== width) {
      canvas.width = canvas.height = width
      gl.viewport(0, 0, width, width)
    }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, eyeMap)
    gl.uniform3f(pose, x, y, shoulder)
    gl.uniform1f(amount, opacity)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0)
    canvas.hidden = false
    photo.style.visibility = 'hidden'
  }
}
