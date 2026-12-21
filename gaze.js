import { createPortrait } from './portrait.js'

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

export async function followPointer(photo, reduced) {
  try {
    await photo.decode()
  } catch {
    return
  }
  if (photo.naturalWidth !== 1254 || photo.naturalHeight !== 1254) return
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
  let surfaces
  const holder = photo.parentElement
  let render
  // Without WebGL, rotate the portrait and the eye surface as one unit.
  function fallback() {
    const layer = document.createElement('div')
    layer.className = 'portrait-layer'
    holder.append(layer)
    layer.append(photo, overlay)
    return (x, y, shoulder, opacity) => {
      overlay.style.opacity = opacity
      layer.style.transform = opacity
        ? `perspective(1050px) translate(${x * 1.5}%,${y * 0.8}%) rotateY(${x * 7}deg) rotateX(${-y * 5}deg) rotateZ(${x * 1.8}deg)`
        : ''
    }
  }

  // Eyes lead, the neck turns a moment later and the shoulders settle last.
  // Integrate critically damped springs so quick reversals don't snap or wobble.
  function joint(frequency) {
    let position = 0,
      speed = 0
    return (target, dt) => {
      const delta = position - target
      const flow = speed + frequency * delta
      const decay = Math.exp(-frequency * dt)
      position = target + (delta + flow * dt) * decay
      speed = (speed - frequency * flow * dt) * decay
      if (Math.abs(position - target) < 0.0007 && Math.abs(speed) < 0.01) {
        position = target
        speed = 0
      }
      return position
    }
  }
  const lookX = joint(38),
    lookY = joint(38),
    yaw = joint(16),
    pitch = joint(16),
    shoulders = joint(10)
  let alpha = 0,
    pointer = null,
    frame = 0,
    last = 0
  function update(now) {
    frame = 0
    const rect = holder.getBoundingClientRect()
    const originX = rect.left + (rect.width * 657) / 1254
    const originY = rect.top + (rect.height * 342) / 1254
    const active =
      pointer &&
      !reduced.matches &&
      originY > 0 &&
      originY < innerHeight &&
      !document.documentElement.classList.contains('film') &&
      !document.querySelector('dialog[open]')
    if (!active && !alpha) return
    if (!render) {
      surfaces = eyes.map((eye) => prepareEye(photo, eye))
      render = createPortrait(photo, overlay, bounds) || fallback()
    }
    const tx = active ? Math.tanh((pointer.x - originX) / (innerWidth * 0.31)) : 0
    const ty = active ? Math.tanh((pointer.y - originY) / (innerHeight * 0.35)) : 0
    const dt = Math.min(0.05, (now - last || 16) / 1000)
    last = now
    const x = lookX(tx, dt),
      y = lookY(ty, dt)
    const headX = yaw(tx, dt),
      headY = pitch(ty, dt)
    const shoulder = shoulders(headX, dt)
    const target = active ? 1 : 0
    alpha = reduced.matches ? 0 : alpha + (target - alpha) * (1 - Math.exp(-dt * 15))
    if (Math.abs(target - alpha) < 0.003) alpha = target
    // Let the eyes settle as the head catches up. Limit travel even during
    // a rapid switch between opposite corners of the viewport.
    const dx = alpha * (-7.2 + 6.8 * Math.tanh(1.28 * x - 0.35 * headX))
    const dy = alpha * (1.65 + 3.2 * Math.tanh(1.3 * y - 0.4 * headY))
    ctx.clearRect(bounds.left, bounds.top, bounds.width, bounds.height)
    for (const eye of surfaces) drawEye(ctx, eye, dx, dy)
    render(headX, headY, shoulder, alpha)
    if (
      alpha &&
      (!active ||
        alpha !== target ||
        x !== tx ||
        y !== ty ||
        headX !== tx ||
        headY !== ty ||
        shoulder !== headX)
    )
      request()
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(update)
  }
  function rest() {
    pointer = null
    request()
  }
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch' || reduced.matches) return
      pointer = { x: event.clientX, y: event.clientY }
      request()
    },
    { passive: true },
  )
  document.documentElement.addEventListener('pointerleave', rest)
  window.addEventListener('blur', rest)
  window.addEventListener('pointercancel', rest)
  reduced.addEventListener('change', rest)
  window.addEventListener(
    'scroll',
    () => {
      if (pointer || alpha) request()
    },
    { passive: true },
  )
  window.addEventListener('resize', rest)
  new MutationObserver(request).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  })
  new MutationObserver(request).observe(document.querySelector('dialog'), {
    attributes: true,
    attributeFilter: ['open'],
  })
}
