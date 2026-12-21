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
  let render,
    pointer,
    frame = 0,
    previous = 0,
    simulate = movement(),
    visible = true
  let lastDraw = 0,
    lastMove = 0,
    blinking = false
  function request() {
    if (!frame) frame = requestAnimationFrame(update)
  }
  function stop() {
    cancelAnimationFrame(frame)
    frame = previous = lastDraw = lastMove = 0
    blinking = false
    pointer = null
    simulate = movement()
    render?.(null)
  }
  function release() {
    pointer = null
    if (render) request()
  }
  function update(now) {
    frame = 0
    if (reduced.matches || document.hidden || !visible) {
      stop()
      return
    }
    const rect = holder.getBoundingClientRect()
    const originX = rect.left + (rect.width * 657) / 1254
    const originY = rect.top + (rect.height * 342) / 1254
    const active =
      pointer && originY > 0 && originY < innerHeight && !root.classList.contains('film') && !modal.open
    if (!active && !previous) return
    if (!render) render = createPortrait(photo) || fallbackPortrait(photo)
    if (!render) return
    const target = active
      ? {
          x: (pointer.x - originX) / (innerWidth * 0.52),
          y: (pointer.y - originY) / (innerHeight * 0.58),
        }
      : null
    const dt = previous ? Math.min(0.085, (now - previous) / 1000) : 1 / 60
    previous = now
    const pose = simulate(target, dt)
    if (pose.resting) {
      render(null)
      previous = 0
      return
    }
    // Once the pose settles, breathing only needs a few redraws per second.
    // Keep every frame during turns and blinks, including the final open lid.
    if (!active || now - lastMove < 1100 || pose.blink || blinking || now - lastDraw >= 50) {
      render(pose)
      lastDraw = now
      blinking = pose.blink > 0
    }
    request()
  }
  window.addEventListener(
    'pointermove',
    (event) => {
      if (
        event.pointerType === 'touch' ||
        reduced.matches ||
        !visible ||
        modal.open ||
        root.classList.contains('film')
      )
        return
      lastMove = performance.now()
      pointer = { x: event.clientX, y: event.clientY }
      request()
    },
    { passive: true },
  )
  root.addEventListener('pointerleave', release)
  window.addEventListener('blur', release)
  window.addEventListener('pointercancel', release)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  reduced.addEventListener('change', () => {
    if (reduced.matches) stop()
  })
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (!visible) stop()
  }).observe(holder)
  new MutationObserver(() => {
    if (root.classList.contains('film')) release()
  }).observe(root, { attributes: true, attributeFilter: ['class'] })
  new MutationObserver(() => {
    if (modal.open) release()
  }).observe(modal, { attributes: true, attributeFilter: ['open'] })
}
