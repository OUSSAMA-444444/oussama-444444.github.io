import test from 'node:test'
import assert from 'node:assert/strict'
import { portrait } from './portrait-config.js'
import { eyelid, mapPointer, movement } from './motion.js'
import { depthAt } from './relief.js'
import { createRig } from './rig.js'

function play(fps = 60) {
  const step = movement(() => 0.5)
  return (target, seconds) => {
    let pose
    for (let i = 0; i < Math.round(fps * seconds); i++) pose = step(target, 1 / fps)
    return pose
  }
}

test('eyes lead a change of direction, followed by the head and then the chest', () => {
  const advance = play()
  const left = { x: -1, y: 0 }
  const right = { x: 1, y: 0 }
  const start = advance(right, 1.2)
  const glance = advance(left, 0.05)
  assert.ok(glance.gx < start.gx && glance.hx > 0 && glance.tx > 0)
  const turn = advance(left, 0.1)
  assert.ok(turn.hx < 0 && turn.tx > 0)
  const settled = advance(left, 1.6)
  assert.ok(settled.tx < 0 && settled.tx === settled.hx)
})

test('a small glance needs less shoulder movement than a full turn', () => {
  const small = play()({ x: 0.1, y: 0 }, 1.5)
  const big = play()({ x: 1, y: 0 }, 1.5)
  assert.ok(small.tx / small.hx < 0.5 * (big.tx / big.hx))
})

test('the same turn takes the same time on different displays', () => {
  const sample = (fps) => {
    const advance = play(fps)
    advance({ x: -1, y: 0.9 }, 0.6)
    return advance({ x: 0.9, y: -1 }, 0.1)
  }
  const reference = sample(60)
  for (const fps of [30, 90, 120]) {
    const pose = sample(fps)
    for (const joint of ['hx', 'hy', 'nx', 'ny', 'tx', 'ty', 'shoulders', 'shoulderPitch', 'gx', 'gy', 'breath']) {
      assert.ok(Math.abs(pose[joint] - reference[joint]) < 0.001, joint)
    }
  }
})

test('leaving during a blink lets both the lids and the chest return to rest', () => {
  const advance = play()
  const closed = advance({ x: 1, y: 1 }, 3.45)
  assert.ok(closed.blink > 0.95)
  const opening = advance(null, 0.1)
  assert.ok(opening.blink < closed.blink && opening.blink > 0)
  const release = advance(null, 0.4)
  assert.ok(release.tx > 0 && !release.resting)
  const neutral = advance(null, 0.9)
  assert.ok(neutral.resting)
  for (const [joint, value] of Object.entries(neutral)) {
    if (joint !== 'resting') assert.equal(Math.abs(value), 0, joint)
  }
})

test('the depth surface covers the full portrait, including its borders', () => {
  for (let i = 0; i <= 144; i++) {
    for (let j = 0; j <= 144; j++) {
      assert.ok(Number.isFinite(depthAt((1254 * i) / 144, (1254 * j) / 144)))
    }
  }
})

test('idle animation does not change the gaze or rotate the body', () => {
  const step = movement(() => 0.5)
  let closed = false
  for (let i = 0; i < 300; i++) {
    const pose = step(null, 1 / 60, true)
    for (const key of ['gx', 'gy', 'hx', 'hy', 'nx', 'ny', 'tx', 'ty', 'shoulders', 'shoulderPitch', 'sway']) assert.equal(pose[key], 0)
    assert.ok(pose.wind > 0 && pose.wind <= 1 && !pose.resting)
    if (pose.blink > 0.98) closed = true
  }
  assert.ok(closed)
})

test('curl inertia trails a fast turn and settles without a permanent offset', () => {
  const advance = play()
  advance({ x: 1, y: 0 }, 1.5)
  const left = { x: -1, y: 0 }
  assert.ok(advance(left, 0.15).sway < 0)
  assert.equal(advance(left, 1.5).sway, 0)
})

test('small pointer jitter cannot shake a settled head', () => {
  const advance = play()
  const held = advance({ x: -0.6, y: 0.3 }, 1.5)
  const jitter = advance({ x: -0.59, y: 0.28 }, 0.5)
  for (const key of ['gx', 'gy', 'hx', 'hy', 'nx', 'ny', 'tx', 'ty']) assert.equal(jitter[key], held[key])
})

test('a parked mouse releases the pose and a deliberate move reengages it', () => {
  const advance = play()
  const left = { x: -1, y: 0 }
  assert.ok(advance(left, 1).hx < -0.75)
  assert.ok(advance(left, 5).resting)
  assert.ok(advance({ x: 0.65, y: 0 }, 0.4).hx > 0.3)
})

test('a deliberate left glance engages the shoulders before the edge of the screen', () => {
  const left = play()({ x: -0.55, y: 0 }, 1.5)
  const right = play()({ x: 0.55, y: 0 }, 1.5)
  const near = play()({ x: -0.1, y: 0.9 }, 1.5)
  assert.ok(left.shoulders < -0.5)
  assert.ok(Math.abs(left.shoulders) > right.shoulders)
  assert.ok(Math.abs(near.shoulders) < 0.015)
})

test('the head leads the neck, shoulders and slower upper torso', () => {
  const advance = play()
  const target = { x: -1, y: 0 }
  const moving = advance(target, 0.2)
  assert.ok(moving.hx < moving.nx && moving.nx < moving.shoulders)
  assert.ok(moving.shoulders < moving.tx && moving.tx < 0)
  const settled = advance(target, 1.4)
  assert.equal(settled.tx, settled.shoulders)
})

function jointPoint(bone, [x, y, z]) {
  return [0, 1, 2].map(i => x * bone[i] + y * bone[i + 4] + z * bone[i + 8] + bone[i + 12])
}

// Recover the actual yaw, pitch and roll uploaded to WebGL. A combined
// trace angle cannot detect a reversed axis or an excessive yaw alone.
function angles(matrices, index) {
  const m = matrices.subarray(index * 16)
  const deg = 180 / Math.PI
  return [Math.atan2(-m[2], m[10]) * deg, Math.asin(-m[6]) * deg, Math.atan2(-m[4], m[5]) * deg]
}

test('absolute joint angles stay bounded during diagonal turns and rapid reversals', () => {
  const rig = createRig()
  const step = movement(() => 0.5)
  const { head, neck, torso, shoulders } = portrait
  const limits = [torso, neck, head, shoulders, shoulders]
  const tol = 0.00001
  for (const x of [-1, 1, -0.5, 0, 1]) {
    for (const y of [0, -1, 1, 0.4]) {
      for (let frame = 0; frame < 80; frame++) {
        const pose = rig(step({ x, y }, 1 / 60))
        for (const [index, joint] of limits.entries()) {
          const [yaw, pitch, roll] = angles(pose, index)
          assert.ok(yaw >= -(joint === head ? head.left : joint.yaw) - tol)
          assert.ok(yaw <= (joint === head ? head.right : joint.yaw) + tol)
          assert.ok(pitch >= -(joint.up ?? joint.pitch) - tol && pitch <= (joint.down ?? joint.pitch) + tol)
          assert.ok(Math.abs(roll) <= (joint.roll ?? joint.lift) + tol)
        }
      }
    }
  }
})

test('absolute yaw reaches the intended angles without adding parent rotations', () => {
  const rig = createRig()
  for (const x of [-1, 1]) {
    const pose = rig(play()({ x, y: 0 }, 1.6))
    const { torso, neck, head, shoulders } = portrait
    const expected = [torso.yaw, neck.yaw, x < 0 ? head.left : head.right, shoulders.yaw, shoulders.yaw]
    expected.forEach((value, i) => assert.ok(Math.abs(angles(pose, i)[0] - x * value) < 0.001))
  }
})

test('horizontal sweep has a quiet centre, continuous control and a soft edge', () => {
  const rig = createRig()
  const rect = { left: 343, top: 146, width: 754, height: 754 }
  const bounds = { left: 0, right: 1440 }
  const sample = x => {
    const target = mapPointer({}, x, 450, rect, bounds)
    return angles(rig(play()(target, 1.6)), 2)[0]
  }
  assert.equal(Math.abs(sample(720)), 0)
  for (const direction of [-1, 1]) {
    const yaw = fraction => direction * sample(720 + direction * fraction * 720)
    const middle = yaw(0.5), edge = yaw(1)
    assert.ok(middle > 0.5 * edge && middle < 0.75 * edge)
    assert.ok(yaw(0.75) < 0.94 * edge)
    assert.ok(edge - yaw(0.9) < yaw(0.6) - middle)
    let last = 0
    for (let i = 1; i <= 100; i++) {
      const current = yaw(i / 100)
      assert.ok(current >= last && current - last < 0.2)
      last = current
    }
  }
})

test('neck and shoulders share pivots with the chest during a left turn', () => {
  const rig = createRig()
  const pose = rig(play()({ x: -1, y: 0 }, 0.2))
  const [chest, neck, skull, left, right] =
    Array.from({ length: 5 }, (_, i) => pose.subarray(16 * i, 16 * (i + 1)))
  for (const [child, parent, pivot] of [
    [neck, chest, [641, 769, 50]],
    [skull, neck, [631, 432, 48]],
    [left, chest, [518, 796, 114]],
    [right, chest, [762, 796, 114]],
  ]) {
    const a = jointPoint(child, pivot)
    const b = jointPoint(parent, pivot)
    a.forEach((value, axis) => assert.ok(Math.abs(value - b[axis]) < 0.001))
  }
  assert.ok(jointPoint(left, [165, 940, 65])[1] > 940)
  assert.ok(jointPoint(right, [1115, 940, 65])[1] < 940)
  assert.ok(Math.abs(jointPoint(chest, [640, 880, 145])[0] - 640) < 8)
})

test('leaving the hero releases all joints while breathing continues', () => {
  const step = movement(() => 0.5)
  const rig = createRig()
  for (let i = 0; i < 60; i++) step({ x: -1, y: 1 }, 1 / 60, true)
  const first = step(null, 1 / 60, true)
  assert.ok(first.hx < -0.6 && first.hx > first.nx && first.nx > first.tx)
  let neutral
  for (let i = 0; i < 100; i++) neutral = step(null, 1 / 60, true)
  assert.ok(neutral.breath > 0 && neutral.gx === 0 && neutral.gy === 0)
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
  rig(neutral).forEach((value, i) => assert.ok(value === identity[i % 16]))
})

test('the same socket-relative target survives image scaling and clipping', () => {
  const x = (544 + 604 + 710 + 768) / 4
  const y = (345.6 + 336.1) / 2
  for (const width of [320, 753.65625, 1254, 1760]) {
    const rect = { left: -63, top: -25, width, height: width }
    const bounds = { left: 0, right: width * 0.92 }
    const origin = rect.left + x * width / 1254
    const pointer = px => mapPointer({}, px, rect.top + y * width / 1254, rect, bounds)
    assert.equal(play()(pointer(origin), 0.6).gx, 0)
    assert.ok(Math.abs(pointer(origin).y) < 1e-10)
    assert.ok(Math.abs(pointer((origin + bounds.right) / 2).x - 0.5) < 1e-10)
    assert.equal(pointer(bounds.left).x, -1)
    assert.equal(pointer(bounds.right).x, 1)
    assert.ok(play()(pointer(origin - width * 0.1), 0.6).gx < 0)
    assert.ok(play()(pointer(origin + width * 0.1), 0.6).gx > 0)
  }
})

test('all corners and rapid reversals keep both iris centres inside the photographed openings', () => {
  const step = movement(() => 0.5)
  const { left, right, leftLimit, rightLimit, upLimit, downLimit } = portrait.eyes
  const pose = {}
  for (const x of [1, -1, 0, 3, -3, 1]) {
    for (const y of [-2, 0, 2]) {
      for (let i = 0; i < 80; i++) {
        assert.equal(step({ x, y }, 1 / 60, true, pose), pose)
        assert.ok(pose.gx >= -leftLimit && pose.gx <= rightLimit)
        assert.ok(pose.gy >= -upLimit && pose.gy <= downLimit)
        for (const { iris, corners } of [left, right]) {
          const pupil = iris[0] + pose.gx * iris[3]
          assert.ok(pupil > corners[0] + 8 && pupil < corners[2] - 8)
        }
        assert.ok(Math.abs(pose.gx * (left.iris[3] - right.iris[3])) < 0.6)
      }
      assert.equal(Math.sign(pose.gx), Math.sign(x))
    }
  }
})

test('blink holds a full seal and reopens more slowly without resetting gaze', () => {
  const { close, hold, open } = portrait.blink
  assert.ok(close < open)
  assert.equal(eyelid(0), 0)
  assert.equal(eyelid(close / 1000), 1)
  assert.equal(eyelid((close + hold) / 1000), 1)
  assert.equal(eyelid((close + hold + open) / 1000), 0)
  const advance = play()
  const target = { x: 1, y: -0.5 }
  // Compare identical clocks because a parked target also begins to release.
  const reference = movement(() => 0.99)
  let before
  for (let i = 0; i < 207; i++) before = reference(target, 1 / 60)
  const during = advance(target, 3.45)
  assert.equal(before.blink, 0)
  assert.equal(during.blink, 1)
  assert.equal(before.gx, during.gx)
  assert.equal(before.gy, during.gy)
})

test('a double blink has an open gap and cannot chain into a third', () => {
  const step = movement(() => 0)
  let started = 0, closed = false
  for (let i = 0; i < 500; i++) {
    const now = step(null, 0.01, true).blink > 0
    if (now && !closed) started++
    closed = now
  }
  assert.equal(started, 2)
})

test('corners retain horizontal reach while limiting combined pitch', () => {
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      const pose = play()({ x, y }, 1.6)
      assert.ok(pose.hx * x > 0.9 && pose.hx * x < 1)
      assert.ok(pose.hy * y > 0 && pose.hy * y < 0.8)
    }
  }
})

test('eye excursion eases back as the head catches up in either direction', () => {
  for (const x of [-1, 1]) {
    const advance = play()
    const glance = advance({ x, y: 0 }, 0.1)
    const settled = advance({ x, y: 0 }, 1.5)
    assert.ok(x * glance.hx < x * settled.hx)
    assert.ok(x * glance.gx > x * settled.gx && x * settled.gx > 0)
  }
})
