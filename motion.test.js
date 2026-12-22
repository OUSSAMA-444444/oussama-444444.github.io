import test from 'node:test'
import assert from 'node:assert/strict'
import { movement } from './motion.js'
import { depthAt } from './relief.js'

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
    for (const joint of ['hx', 'hy', 'tx', 'ty', 'shoulders', 'gx', 'gy', 'breath']) {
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
    for (const key of ['gx', 'gy', 'hx', 'hy', 'tx', 'ty', 'shoulders', 'sway']) assert.equal(pose[key], 0)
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
  for (const key of ['gx', 'gy', 'hx', 'hy', 'tx', 'ty']) assert.equal(jitter[key], held[key])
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
