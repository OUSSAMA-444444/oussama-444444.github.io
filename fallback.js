// Measurements in the original portrait's 1254 × 1254 coordinate system.
// The lids remain part of the photo. Only the visible surface underneath moves.
const eyes = [
  {
    lid: 'M 546 355.4 Q 561 344 575 340.1 C 588 336.5 594 341 602.5 349.5 Q 576 358.5 546 355.4 Z',
    iris: [580.3, 345, 14.4],
    tilt: -0.115,
    white: ['#3f252c', '#938793', '#aca0a9', '#684142'],
  },
  {
    lid: 'M 710.5 340.4 C 720 335 737 329.6 749 328.8 Q 761 328 768.4 344.1 C 746 344.6 729 340 710.5 340.4 Z',
    iris: [751.9, 335.9, 12.9],
    tilt: 0.067,
    white: ['#834848', '#c6bbc4', '#c9bbbe', '#723a38'],
  },
]
const bounds = { left: 540, top: 323, width: 235, height: 39 }
const scale = 2

function prepareEye(photo, eye) {
  const [x, y, r] = eye.iris
  const lid = new Path2D(eye.lid)
  // Sample the original iris and catchlight. Extend the dark limbal ring where
  // the upper and lower lids conceal the edges of the iris at rest.
  const texture = document.createElement('canvas')
  texture.width = texture.height = 64
  const brush = texture.getContext('2d')
  brush.scale(scale, scale)
  brush.translate(16 - x, 16 - y)
  const brown = brush.createRadialGradient(x, y, 2, x, y, r)
  brown.addColorStop(0, '#0f0706')
  brown.addColorStop(0.68, '#40221a')
  brown.addColorStop(1, '#160c0a')
  brush.fillStyle = brown
  brush.beginPath()
  brush.arc(x, y, r, 0, Math.PI * 2)
  brush.fill()
  brush.clip()
  // Use only the central photograph for the pupil, excluding the waterline.
  brush.beginPath()
  brush.ellipse(x, y, r - 1.7, 8, eye.tilt, 0, Math.PI * 2)
  brush.clip()
  brush.clip(lid)
  brush.drawImage(photo, 0, 0)
  return { ...eye, lid, texture }
}

function drawEye(ctx, eye, dx, dy) {
  // A shared offset preserves the photographed interocular distance and
  // vertical alignment. Never aim each eye at a separate point on the screen.
  const [x, y] = eye.iris
  const yaw = dx / 39,
    pitch = dy / 39
  const u = x + dx
  const v = y + dy
  ctx.save()
  ctx.clip(eye.lid)
  const white = ctx.createLinearGradient(x - 31, y, x + 30, y)
  eye.white.forEach((color, i) => white.addColorStop([0, 0.39, 0.65, 1][i], color))
  ctx.fillStyle = white
  ctx.fillRect(x - 50, y - 20, 90, 40)
  ctx.save()
  ctx.translate(u, v)
  ctx.scale(Math.cos(yaw), Math.cos(pitch))
  ctx.drawImage(eye.texture, -16, -16, 32, 32)
  ctx.restore()
  // Keep the shadow cast by the lashes attached to the lid.
  const shade = ctx.createLinearGradient(x, y - 9, x - 19 * eye.tilt, y + 10)
  shade.addColorStop(0, 'rgba(29,8,10,.62)')
  shade.addColorStop(0.4, 'rgba(44,18,16,.08)')
  shade.addColorStop(0.74, 'rgba(33,15,15,.02)')
  shade.addColorStop(1, 'rgba(62,24,25,.25)')
  ctx.fillStyle = shade
  ctx.fillRect(x - 50, y - 20, 90, 40)
  ctx.lineWidth = 5
  ctx.strokeStyle = 'rgba(40,15,18,.16)'
  ctx.stroke(eye.lid)
  ctx.lineWidth = 2.4
  ctx.strokeStyle = 'rgba(49,18,19,.36)'
  ctx.stroke(eye.lid)
  ctx.restore()
}

export function fallbackPortrait(photo) {
  const overlay = document.createElement('canvas')
  const ctx = overlay.getContext('2d', { willReadFrequently: true })
  if (!ctx) return
  overlay.className = 'gaze'
  overlay.setAttribute('aria-hidden', 'true')
  overlay.width = bounds.width * scale
  overlay.height = bounds.height * scale
  for (const [key, value] of Object.entries(bounds))
    overlay.style[key] = (100 * value) / photo.naturalWidth + '%'
  ctx.scale(scale, scale)
  ctx.translate(-bounds.left, -bounds.top)

  const surfaces = eyes.map((eye) => prepareEye(photo, eye))
  const holder = photo.parentElement
  const layer = document.createElement('div')
  layer.className = 'portrait-layer'
  holder.append(layer)
  layer.append(photo, overlay)
  return (pose) => {
    if (!pose) {
      overlay.style.opacity = 0
      layer.style.transform = ''
      return
    }
    const { gx, gy, hx, hy, tx, ty, breath, attention } = pose
    ctx.clearRect(bounds.left, bounds.top, bounds.width, bounds.height)
    for (const eye of surfaces) drawEye(ctx, eye, gx, gy)
    overlay.style.opacity = attention
    const left = Math.max(0, -hx)
    const lean = tx * 1.36 + hx * 0.38 - Math.max(0, -tx) * 1.32
    const tilt = pose.shoulders * 0.85 + hx * 0.12 + left * 0.23
    layer.style.transform = `perspective(1700px) translate(${lean}%,${ty * 0.28 + hy * 0.41 - breath * 0.23}%) rotateY(${hx * 1.6 - left * 0.9}deg) rotateX(${-hy * 1.2}deg) rotateZ(${tilt}deg)`
  }
}
