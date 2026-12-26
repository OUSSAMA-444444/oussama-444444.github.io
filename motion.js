import { portrait as config } from './portrait-config.js'

const { blink, eyes, pointer, response } = config
const unit = n => Math.max(0, Math.min(1, n))
const ease = t => t * t * (3 - 2 * t)
const between = ([min, max], random) => min + (max - min) * random()

// Normalise against the unmasked image, even when its edges are cropped by
// the hero. Use the midpoint of the sockets, not the off-centre pupils.
export function mapPointer(out, x, y, rect) {
  const a = config.eyes.left.corners, b = config.eyes.right.corners
  const centreX = (a[0] + a[2] + b[0] + b[2]) / (4 * config.size)
  const centreY = (config.eyes.left.iris[1] + config.eyes.right.iris[1]) / (2 * config.size)
  out.x = ((x - rect.left) / rect.width - centreX) / config.pointer.reachX
  out.y = ((y - rect.top) / rect.height - centreY) / config.pointer.reachY
  return out
}

// Exact step response with persistent velocity. Real poles only, even when
// tuning damping. All joints sample the same target once per display frame.
function spring(ms) {
  const rate = 3000 / ms
  const damping = Math.max(1, response.damping)
  const fast = rate * (damping + Math.sqrt(damping * damping - 1))
  const slow = rate * rate / fast
  let value = 0, velocity = 0
  return (target, dt) => {
    const distance = value - target
    const decay = Math.exp(-slow * dt)
    const slope = velocity + slow * distance
    const integral = fast - slow < 1e-6 ? dt : -Math.expm1((slow - fast) * dt) / (fast - slow)
    value = target + decay * (distance + slope * integral)
    velocity = decay * (velocity - fast * slope * integral)
    if (Math.abs(value - target) < 0.0003 && Math.abs(velocity) < 0.004) {
      velocity = 0
      value = target
    }
    return value
  }
}

// A blink changes only the aperture. Tracking continues underneath it.
export function eyelid(seconds) {
  const t = seconds * 1000
  if (t < 0 || t >= blink.close + blink.hold + blink.open) return 0
  if (t < blink.close) return ease(t / blink.close)
  if (t < blink.close + blink.hold) return 1
  const opening = (t - blink.close - blink.hold) / blink.open
  return 1 - ease(opening * (1.35 - 0.35 * opening))
}

function compensate(look, head, share) {
  if (look * head <= 0) return look
  return Math.sign(look) * Math.max(0, Math.abs(look) - Math.abs(head) * share)
}

function excursion(value, negative, positive, sensitivity) {
  const limit = value < 0 ? negative : positive
  return limit * Math.tanh(value * sensitivity * eyes.sensitivity)
}

export function movement(random = Math.random) {
  const lookX = spring(response.eyes), lookY = spring(response.eyes)
  const headX = spring(response.head), headY = spring(response.head)
  const neckX = spring(response.neck), neckY = spring(response.neck)
  const torsoX = spring(response.torso), torsoY = spring(response.torso)
  const clavicles = spring(response.shoulders)
  const hair = spring(response.hair), engage = spring(response.torso)
  let fixed = false, x = 0, y = 0, quiet = 0
  let clock = 0, blinkAt = -10, tempo = 1, second = false
  let due = between(blink.first, random)
  return (target, dt, ambient = false, pose = {}) => {
    clock += dt
    if (!target) {
      fixed = false
      x = y = 0
    } else if (!fixed || Math.hypot(target.x - x, target.y - y) >
      (quiet < pointer.quiet ? 0.001 : pointer.jitter)) {
      fixed = true
      x = target.x
      y = target.y
      quiet = 0
    }
    quiet += dt
    const interest = fixed ? 1 - ease(unit((quiet - pointer.releaseAfter) / pointer.releaseDuration)) : 0
    const awake = interest > 0 || ambient
    const distance = Math.hypot(x, y)
    // Radial falloff avoids both square corners and a hard stop at the edge.
    const gain = interest * unit(config.intensity) * ease(unit((distance - pointer.deadZone) / 0.065))
      * 0.88 * Math.tanh(1.8 * distance) / Math.max(distance, 0.001)
    const gx = lookX(x * gain, dt), gy = lookY(y * gain, dt)
    const effort = ease(unit(distance * interest))
    const turn = gain * (0.32 + 0.68 * effort) * config.head.sensitivity
    const hx = headX(x * turn, dt), hy = headY(y * turn, dt)
    pose.hx = hx
    pose.hy = hy
    pose.nx = neckX(x * turn, dt)
    pose.ny = neckY(y * turn, dt)
    // A downward glance alone never recruits the clavicles.
    const reach = ease(unit((Math.abs(x) * interest - 0.1) / (x < 0 ? 0.51 : 0.78)))
    const drive = x * gain * reach * config.head.sensitivity
    pose.tx = torsoX(drive, dt)
    pose.ty = torsoY(y * turn * effort, dt)
    pose.shoulders = clavicles(drive, dt)

    if (awake && clock >= due) {
      blinkAt = clock - due <= dt ? due : clock
      tempo = 1 + blink.variation * (2 * random() - 1)
      second = !second && random() < blink.doubleChance
      const duration = (blink.close + blink.hold + blink.open) / (1000 * tempo)
      due = blinkAt + (second ? duration + between(blink.gap, random) : between(blink.interval, random))
    }
    pose.blink = eyelid((clock - blinkAt) * tempo)
    pose.sway = hx - hair(hx, dt)
    const phase = clock * 1.38 + 0.13 * Math.sin(clock * 0.64)
    const engaged = engage(awake ? 1 : 0, dt)
    pose.breath = engaged * (0.5 - 0.5 * Math.cos(phase + 0.18 * (1 - Math.cos(phase))))
    pose.time = engaged ? clock : 0
    pose.wind = engaged

    // One face-local command for both eyes. Compensate only while the
    // head and fixation agree, so release never flicks the eyes backwards.
    const localX = compensate(gx, hx, eyes.counterYaw)
    const localY = compensate(gy, hy, eyes.counterPitch)
    pose.gx = excursion(localX, eyes.leftLimit, eyes.rightLimit, 1.95)
    pose.gy = excursion(localY, eyes.upLimit, eyes.downLimit, 1.55)
    pose.resting = !awake && !pose.sway && !engaged && !pose.blink && !hx && !hy &&
      !pose.nx && !pose.ny && !pose.tx && !pose.ty && !pose.shoulders && !gx && !gy
    return pose
  }
}
