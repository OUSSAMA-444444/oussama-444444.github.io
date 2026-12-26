import { portrait as config } from './portrait-config.js'
import { pitchDegrees, yawDegrees } from './rig.js'

const { blink, eyes, head, pointer, response, torso } = config
const unit = n => Math.max(0, Math.min(1, n))
const ease = t => t * t * (3 - 2 * t)
const between = ([min, max], random) => min + (max - min) * random()

// Normalise against the unmasked image, even when its edges are cropped by
// the hero. Use the midpoint of the sockets, not the off-centre pupils.
export function mapPointer(out, x, y, rect, bounds) {
  const a = config.eyes.left.corners, b = config.eyes.right.corners
  const centreX = (a[0] + a[2] + b[0] + b[2]) / (4 * config.size)
  const centreY = (config.eyes.left.iris[1] + config.eyes.right.iris[1]) / (2 * config.size)
  // Separate spans let the same turn reach both edges, including when
  // the portrait is off-centre or partly cropped at a breakpoint.
  const originX = rect.left + rect.width * centreX
  const span = x < originX ? originX - bounds.left : bounds.right - originX
  out.x = (x - originX) / Math.max(1, span)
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

function compensate(look, degrees, share) {
  if (look * degrees <= 0) return look
  return Math.sign(look) * Math.max(0, Math.abs(look) - Math.abs(degrees) * share)
}

function excursion(value, negative, positive, sensitivity) {
  const limit = value < 0 ? negative : positive
  return limit * Math.tanh(value * sensitivity * eyes.sensitivity)
}

// Remove the dead zone continuously on each axis. A vertical glance
// must not switch on horizontal motion when crossing the centre.
function axis(value) {
  return Math.sign(value) * Math.max(0, Math.abs(value) - pointer.deadZone) / (1 - pointer.deadZone)
}

// Match both endpoints for every sensitivity. The quadratic component
// leaves fine control near centre and tanh softens the last part of a turn.
function yawTarget(x) {
  const t = unit(Math.abs(x))
  const travel = t * (head.centreGain + (1 - head.centreGain) * t)
  const k = Math.max(0.001, head.sensitivity)
  return Math.sign(x) * Math.tanh(k * travel) / Math.tanh(k)
}

export function movement(random = Math.random) {
  const lookX = spring(response.eyes), lookY = spring(response.eyes)
  const headX = spring(response.head), headY = spring(response.head)
  const neckX = spring(response.neck), neckY = spring(response.neck)
  const torsoX = spring(response.torso), torsoY = spring(response.torso)
  const shoulderX = spring(response.shoulders), shoulderY = spring(response.shoulders)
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
    const strength = interest * unit(config.intensity)
    // Keep the eye target binocular. Give yaw its own travel so looking
    // towards a top or bottom corner doesn't cancel the horizontal turn.
    const dx = axis(x), dy = axis(y)
    const distance = Math.hypot(dx, dy)
    const gain = distance ? strength * Math.tanh(eyes.gain * distance) / distance : 0
    const gx = lookX(dx * gain, dt), gy = lookY(dy * gain, dt)
    const yaw = yawTarget(dx)
    const effort = ease(unit(Math.abs(dy)))
    const pitch = Math.tanh(head.pitchGain * dy) * (head.centrePitch + (1 - head.centrePitch) * effort)
    const turn = strength * yaw * (1 - head.cornerYawLoss * pitch * pitch)
    const nod = strength * pitch * (1 - head.cornerPitchLoss * yaw * yaw)
    const hx = headX(turn, dt), hy = headY(nod, dt)
    pose.hx = hx
    pose.hy = hy
    pose.nx = neckX(turn, dt)
    pose.ny = neckY(nod, dt)

    // Each joint filters an absolute target, never the preceding joint's
    // angle. Small glances and vertical movement do not twist the shirt.
    const full = x < 0 ? torso.fullLeft : torso.fullRight
    const drive = turn * ease(unit((Math.abs(x) - torso.start) / (full - torso.start)))
    pose.shoulders = shoulderX(drive, dt)
    pose.shoulderPitch = shoulderY(nod * effort, dt)
    pose.tx = torsoX(drive, dt)
    pose.ty = torsoY(nod * effort, dt)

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
    const localX = compensate(gx, yawDegrees(hx), eyes.counterYaw)
    const localY = compensate(gy, pitchDegrees(hy), eyes.counterPitch)
    pose.gx = excursion(localX, eyes.leftLimit, eyes.rightLimit, eyes.horizontal)
    pose.gy = excursion(localY, eyes.upLimit, eyes.downLimit, eyes.vertical)
    pose.resting = !awake && !pose.sway && !engaged && !pose.blink && !hx && !hy &&
      !pose.nx && !pose.ny && !pose.tx && !pose.ty && !pose.shoulders && !pose.shoulderPitch && !gx && !gy
    return pose
  }
}
