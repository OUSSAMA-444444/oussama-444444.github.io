import { createPortrait } from './portrait.js'
import { diagnostics } from './portrait-debug.js'
import { mapPointer, movement } from './motion.js'
import { portrait as config } from './portrait-config.js'

export async function followPointer(photo, reduced) {
  const events = new AbortController()
  const { signal } = events
  const hero = photo.closest('.hero')
  const root = document.documentElement
  const modal = document.querySelector('dialog')
  const holder = photo.parentElement
  const target = {}, pose = {}
  let debug
  let render, rect, bounds, tracking = false, x = 0, y = 0
  let unavailable = false, dirty = true
  let frame = 0, previous = 0, lastDraw = 0, lastMove = 0
  let visible = false, blinking = false
  let simulate = movement()
  const paused = () => signal.aborted || unavailable || !visible || reduced.matches ||
    document.hidden || root.classList.contains('film') || modal.open

  function request() {
    if (!frame) frame = requestAnimationFrame(update)
  }
  function refresh() {
    if (!paused()) {
      dirty = true
      request()
      return
    }
    cancelAnimationFrame(frame)
    frame = previous = lastDraw = lastMove = 0
    blinking = tracking = false
    simulate = movement()
    render?.(null)
    debug?.show(null)
  }
  function release() {
    tracking = false
    lastMove = performance.now()
  }
  function invalidate() {
    dirty = true
  }
  function restore() {
    render = null
    unavailable = false
    refresh()
  }
  function fallback() {
    unavailable = true
    refresh()
  }
  function update(now) {
    frame = 0
    if (paused()) return refresh()
    if (!render) {
      render = createPortrait(photo, fallback, restore, !!debug)
      if (!render) return fallback()
    }
    const redraw = dirty
    if (dirty) {
      bounds = hero.getBoundingClientRect()
      rect = photo.getBoundingClientRect()
      dirty = false
      if (tracking && (y < bounds.top || y >= bounds.bottom ||
          x < bounds.left || x >= bounds.right)) release()
    }
    const dt = previous ? Math.min(0.1, (now - previous) / 1000) : 1 / 60
    previous = now
    simulate(tracking ? mapPointer(target, x, y, rect, bounds) : null, dt, true, pose)
    // Display cadence during motion, including the return from a parked
    // pointer. Between blinks the breeze alone needs only half as many draws.
    const sinceMove = (now - lastMove) / 1000
    const returning = tracking && sinceMove >= config.pointer.releaseAfter &&
      sinceMove < config.pointer.releaseAfter + config.pointer.releaseDuration + 1
    if (redraw || sinceMove < 1.15 || returning || pose.blink || blinking || now - lastDraw >= 32) {
      render(pose, rect.width)
      debug?.show(pose, tracking && target, x, y)
      lastDraw = now
      blinking = pose.blink > 0
    }
    request()
  }

  try {
    await photo.decode()
  } catch {
    return
  }
  if (photo.naturalWidth !== config.size || photo.naturalHeight !== config.size) return
  if (import.meta.env.DEV && (config.debug || new URLSearchParams(location.search).has('portraitDebug'))) {
    debug = diagnostics()
  }
  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || paused()) return
    lastMove = performance.now()
    tracking = true
    x = event.clientX
    y = event.clientY
  }, { passive: true, signal })
  hero.addEventListener('pointerleave', release, { signal })
  hero.addEventListener('pointercancel', release, { signal })
  window.addEventListener('blur', release, { signal })
  window.addEventListener('scroll', invalidate, { passive: true, signal })
  window.addEventListener('resize', invalidate, { signal })
  const resize = new ResizeObserver(invalidate)
  resize.observe(holder)
  resize.observe(hero)
  document.addEventListener('visibilitychange', refresh, { signal })
  reduced.addEventListener('change', refresh, { signal })
  const eyeLine = document.createElement('span')
  eyeLine.style.cssText = 'position:absolute;left:50%;top:27%;width:1px;height:1px;pointer-events:none'
  holder.append(eyeLine)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    refresh()
  })
  visibility.observe(eyeLine)
  const modes = new MutationObserver(refresh)
  modes.observe(root, { attributes: true, attributeFilter: ['class'] })
  modes.observe(modal, { attributes: true, attributeFilter: ['open'] })

  function dispose() {
    events.abort()
    visibility.disconnect()
    resize.disconnect()
    modes.disconnect()
    eyeLine.remove()
    refresh()
    render?.dispose()
    debug?.remove()
  }
  window.addEventListener('pagehide', event => {
    if (!event.persisted) dispose()
  }, { signal })
  if (import.meta.hot) import.meta.hot.dispose(dispose)
  return dispose
}
