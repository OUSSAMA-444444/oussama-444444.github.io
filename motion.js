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
  if (t < 0 || t >= 0.202) return 0
  if (t < 0.066) return ease(t / 0.066)
  if (t < 0.089) return 1
  return 1 - ease((t - 0.089) / 0.113)
}

export function movement(random = Math.random) {
  const lookX = spring(32),
    lookY = spring(32)
  const headX = spring(13),
    headY = spring(13)
  const neckX = spring(10.8),
    neckY = spring(10.8)
  const torsoX = spring(8.8),
    torsoY = spring(8.8)
  const clavicles = spring(7.8)
  const hair = spring(10)
  const focus = spring(32)
  const engage = spring(8.8)
  let fixation = null, quiet = 0
  let clock = 0,
    blinkAt = -10,
    tempo = 1,
    due = 2.8 + random() * 1.1
  return (target, dt, ambient = false) => {
    clock += dt

    // Keep diagonal moves within the same anatomical range as horizontal turns.
    // Ignore hand tremor when still, but track continuously during a sweep.
    if (!target) fixation = null
    else if (!fixation || Math.hypot(target.x - fixation.x, target.y - fixation.y) >
      (quiet < 0.12 ? 0.001 : 0.026)) {
      fixation = { x: target.x, y: target.y }
      quiet = 0
    }
    quiet += dt
    // A parked cursor should not pin the head at an extreme indefinitely.
    // Gradually release the pose so the next glance starts from rest.
    const interest = fixation ? 1 - ease(clamp((quiet - 3.4) / 1.1, 0, 1)) : 0
    const awake = interest > 0 || ambient
    const attention = focus(interest, dt)
    const x = clamp(fixation?.x ?? 0, -1, 1)
    const y = clamp(fixation?.y ?? 0, -1, 1)
    const distance = Math.hypot(x, y)
    const gain = (interest * 1.12) / Math.sqrt(1 + 0.62 * distance * distance)
    const gx = lookX(x * gain, dt),
      gy = lookY(y * gain, dt)
    const effort = ease(Math.min(1, distance * interest))
    const turn = gain * (0.32 + 0.68 * effort)
    const hx = headX(x * turn, dt)
    const hy = headY(y * turn, dt)
    const nx = neckX(x * turn, dt)
    const ny = neckY(y * turn, dt)
    // Small glances don't shift body weight. Larger turns start in the neck
    // and recruit the whole upper body, with a short delay from inertia.
    // Let the chest engage well before the left edge. Base this on the
    // horizontal reach alone, so looking down cannot trigger a shoulder turn.
    const reach = ease(clamp((Math.abs(x) * interest - 0.06) / (x < 0 ? 0.56 : 0.8), 0, 1))
    const drive = x * gain * (0.07 + 0.93 * reach)
    const tx = torsoX(drive, dt)
    const shoulders = clavicles(drive, dt)
    const ty = torsoY(y * gain * (0.06 + 0.94 * effort), dt)
    const shift = Math.hypot(gx - hx, gy - hy)
    if (awake && (clock >= due || (clock - blinkAt > 2.4 && clock > 1.7 && shift > 0.56))) {
      blinkAt = clock >= due && clock - due <= dt ? due : clock
      tempo = 0.91 + 0.18 * random()
      due = clock + 3.4 + random() * 2.7
    }
    const blink = eyelid((clock - blinkAt) * tempo)
    const sway = hx - hair(hx, dt)
    const phase = clock * 1.38 + 0.13 * Math.sin(clock * 0.64)
    const chestEngaged = engage(awake ? 1 : 0, dt)
    // Inhale a little faster than the return, without pausing at either end.
    const breath = chestEngaged * (0.5 - 0.5 * Math.cos(phase + 0.18 * (1 - Math.cos(phase))))
    // The eye sockets have a fixed separation. As the head reaches its
    // target the eyes counter-rotate a little, maintaining the fixation.
    return {
      gx: clamp(-8.1 * attention + 10.2 * gx - 1.9 * hx, -16, 0.8),
      gy: clamp(1.75 * attention + 4.4 * gy - 1.1 * hy, -2.2, 4.8),
      hx,
      hy,
      nx,
      ny,
      tx,
      ty,
      shoulders,
      blink,
      breath,
      attention,
      time: chestEngaged ? clock : 0,
      wind: chestEngaged,
      sway,
      resting: !awake && !sway && !attention && !chestEngaged && !blink && !hx && !hy && !nx && !ny && !tx && !ty && !shoulders && !gx && !gy,
    }
  }
}
