import { createPortrait } from './portrait.js'
import { fallbackPortrait } from './fallback.js'
import { movement } from './motion.js'

export async function followPointer(photo, reduced) {
  try {
    await photo.decode()
  } catch {
    return
  }
  if (photo.naturalWidth !== 1254 || photo.naturalHeight !== 1254) return
  const holder = photo.parentElement
  const root = document.documentElement
  const modal = document.querySelector('dialog')
  let render, pointer
  let frame = 0, previous = 0, lastDraw = 0, lastMove = 0
  let visible = false, ambient = false, blinking = false
  let simulate = movement()

  const paused = () =>
    !visible || reduced.matches || document.hidden || root.classList.contains('film') || modal.open

  function request() {
    if (!frame) frame = requestAnimationFrame(update)
  }

  function refresh() {
    if (!paused()) {
      request()
      return
    }
    cancelAnimationFrame(frame)
    frame = previous = lastDraw = lastMove = 0
    blinking = false
    pointer = null
    simulate = movement()
    render?.(null)
  }

  function release() {
    pointer = null
    lastMove = performance.now()
    if (render && !paused()) request()
  }

  function update(now) {
    frame = 0
    if (paused()) {
      refresh()
      return
    }
    if (!render) {
      render = createPortrait(photo)
      ambient = Boolean(render)
      if (!render) render = fallbackPortrait(photo)
      if (!render) return
    }
    let target = null
    if (pointer) {
      const rect = holder.getBoundingClientRect()
      const originX = rect.left + (rect.width * 657) / 1254
      const originY = rect.top + (rect.height * 342) / 1254
      target = {
        x: (pointer.x - originX) / (innerWidth * 0.52),
        y: (pointer.y - originY) / (innerHeight * 0.58),
      }
    }
    const dt = previous ? Math.min(0.085, (now - previous) / 1000) : 1 / 60
    previous = now
    const pose = simulate(target, dt, ambient)
    if (pose.resting) {
      render(null)
      previous = 0
      return
    }
    // Use the display cadence for tracking and blinks, 30 fps for the breeze.
    if (!lastDraw || now - lastMove < 1100 || pose.blink || blinking || now - lastDraw >= 32) {
      render(pose)
      lastDraw = now
      blinking = pose.blink > 0
    }
    request()
  }
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch' || paused()) return
      lastMove = performance.now()
      pointer = { x: event.clientX, y: event.clientY }
      request()
    },
    { passive: true },
  )
  root.addEventListener('pointerleave', release)
  window.addEventListener('blur', release)
  window.addEventListener('pointercancel', release)
  document.addEventListener('visibilitychange', refresh)
  reduced.addEventListener('change', refresh)
  // Only run the ambient animation while the face is on screen.
  const eyeLine = document.createElement('span')
  eyeLine.style.cssText = 'position:absolute;left:50%;top:27%;width:1px;height:1px;pointer-events:none'
  holder.append(eyeLine)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    refresh()
  }).observe(eyeLine)
  new MutationObserver(refresh).observe(root, { attributes: true, attributeFilter: ['class'] })
  new MutationObserver(refresh).observe(modal, { attributes: true, attributeFilter: ['open'] })
}
