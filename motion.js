// A fixation is shared by the gaze, skull and chest. All joints are solved
// against the same clock, including the last few frames on pointer exit.
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
const ease = (t) => t * t * (3 - 2 * t)

function spring(rate) {
  let value = 0,
    velocity = 0
  return (target, dt) => {
    const distance = value - target
    const slope = velocity + rate * distance
    const decay = Math.exp(-rate * dt)
    value = target + (distance + slope * dt) * decay
    velocity = (velocity - rate * slope * dt) * decay
    if (Math.abs(value - target) < 0.0003 && Math.abs(velocity) < 0.004) {
      velocity = 0
      value = target
    }
    return value
  }
}

// Short, fast closure followed by a slower reopening. Durations in seconds.
export function eyelid(t) {
  if (t < 0 || t >= 0.235) return 0
  if (t < 0.078) return ease(t / 0.078)
  if (t < 0.104) return 1
  return 1 - ease((t - 0.104) / 0.131)
}

export function movement(random = Math.random) {
  const lookX = spring(40),
    lookY = spring(40)
  const headX = spring(15),
    headY = spring(15)
  const torsoX = spring(9.8),
    torsoY = spring(9.8)
  const focus = spring(40)
  const engage = spring(9.8)
  let clock = 0,
    blinkAt = -10,
    due = 2.8 + random() * 1.1
  return (target, dt) => {
    clock += dt
    const attention = focus(target ? 1 : 0, dt)
    // Keep diagonal moves within the same anatomical range as horizontal turns.
    const x = clamp(target?.x ?? 0, -1, 1)
    const y = clamp(target?.y ?? 0, -1, 1)
    const distance = Math.hypot(x, y)
    const gain = 1.35 / Math.sqrt(1 + 1.1 * distance * distance)
    const gx = lookX(x * gain, dt),
      gy = lookY(y * gain, dt)
    const effort = ease(Math.min(1, distance))
    const hx = headX(x * gain * (0.64 + 0.36 * effort), dt)
    const hy = headY(y * gain * (0.65 + 0.35 * effort), dt)
    // Small glances don't shift body weight. Larger turns start in the neck
    // and recruit the whole upper body, with a short delay from inertia.
    const tx = torsoX(x * gain * (0.28 + 0.72 * effort), dt)
    const ty = torsoY(y * gain * (0.28 + 0.72 * effort), dt)
    if (target && (clock >= due || (clock - blinkAt > 2.4 && clock > 1.7 && Math.abs(gx - hx) > 0.56))) {
      blinkAt = clock
      due = clock + 3.4 + random() * 2.7
    }
    const blink = eyelid(clock - blinkAt)
    const phase = clock * 1.38 + 0.13 * Math.sin(clock * 0.64)
    const chestEngaged = engage(target ? 1 : 0, dt)
    const breath = chestEngaged * (0.5 - 0.5 * Math.cos(phase))
    // The eye sockets have a fixed separation. As the head reaches its
    // target the eyes counter-rotate a little, maintaining the fixation.
    return {
      gx: clamp(-8.4 * attention + 9.8 * gx - 2.6 * hx, -16.8, 1.5),
      gy: clamp(1.9 * attention + 5.9 * gy - 1.25 * hy, -3.4, 6.65),
      hx,
      hy,
      tx,
      ty,
      blink,
      breath,
      attention,
      resting: !target && !attention && !chestEngaged && !blink && !hx && !hy && !tx && !ty && !gx && !gy,
    }
  }
}
