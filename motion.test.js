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
  const settled = advance(left, 1.2)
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
    for (const joint of ['hx', 'hy', 'nx', 'ny', 'tx', 'ty', 'shoulders', 'gx', 'gy', 'breath']) {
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
    for (const key of ['gx', 'gy', 'hx', 'hy', 'nx', 'ny', 'tx', 'ty', 'shoulders', 'sway']) assert.equal(pose[key], 0)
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

test('the collar follows the head and the shoulders settle just after the collar', () => {
  const advance = play()
  const target = { x: -1, y: 0 }
  const moving = advance(target, 0.2)
  assert.ok(moving.hx < moving.tx && moving.tx < moving.shoulders && moving.shoulders < 0)
  const settled = advance(target, 1.4)
  assert.equal(settled.tx, settled.shoulders)
})

function jointPoint(bone, [x, y, z]) {
  return [0, 1, 2].map(i => x * bone[i] + y * bone[i + 4] + z * bone[i + 8] + bone[i + 12])
}

test('joint rotations stay within range on diagonal turns and fast reversals', () => {
  const rig = createRig()
  const step = movement(() => 0.5)
  for (const x of [-1, 1, -0.5, 0, 1]) {
    for (const y of [0, -1, 1, 0.4]) {
      for (let frame = 0; frame < 80; frame++) {
        const pose = rig(step({ x, y }, 1 / 60))
        for (const [index, limit] of [2.1, 4.4, 8, 3, 3].entries()) {
          const m = pose.subarray(index * 16)
          const trace = m[0] + m[5] + m[10]
          const angle = Math.acos(Math.min(1, (trace - 1) / 2)) * 180 / Math.PI
          assert.ok(angle <= limit, 'joint ' + index + ' rotated ' + angle)
        }
      }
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
    const pointer = dx => mapPointer({}, rect.left + (x + dx) * width / 1254,
      rect.top + y * width / 1254, rect)
    assert.equal(play()(pointer(0), 0.6).gx, 0)
    assert.ok(Math.abs(pointer(0).y) < 1e-10)
    assert.ok(Math.abs(pointer(150).x - 150 / (1254 * portrait.pointer.reachX)) < 1e-10)
    assert.ok(play()(pointer(-150), 0.6).gx < 0 && play()(pointer(150), 0.6).gx > 0)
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
