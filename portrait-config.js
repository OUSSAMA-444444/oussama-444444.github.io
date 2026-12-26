// Calibration is in the uncropped WebP's pixels, +X right, +Y down, +Z forward.
// Left and right always mean the viewer's sides. Keep the two eyes paired.
export const portrait = {
  debug: false, // Development only. Also available with ?portraitDebug
  size: 1254,
  intensity: 1, // 0..1, scales voluntary motion
  pointer: {
    reachX: 0.94, reachY: 0.69, // fractions of the rendered photo
    deadZone: 0.022, jitter: 0.024, quiet: 0.12,
    releaseAfter: 3.4, releaseDuration: 1.1, // seconds at a parked pointer
  },
  eyes: {
    // [iris x, y, radius, projected travel scale], [x0, y0, x1, y1] at lash corners
    left: { iris: [580.3, 345.6, 14.4, 1], corners: [544, 355.6, 604, 349] },
    right: { iris: [751.7, 336.1, 13, 0.96], corners: [710, 341, 768, 343.8] },
    // The photograph is already looking right and up. Only a narrow
    // crescent of sclera remains on those sides.
    sensitivity: 1, leftLimit: 14.5, rightLimit: 2.45, upLimit: 2.3, downLimit: 4.4,
    counterYaw: 0.2, counterPitch: 0.18,
  },
  blink: {
    close: 82, hold: 27, open: 139, // milliseconds
    variation: 0.09, interval: [3.1, 6.9], first: [2.8, 3.9], // seconds
    doubleChance: 0.055, gap: [0.13, 0.23],
    lowerShare: 0.12,
  },
  // Approximate ms to 80% of a step at critical damping. Increasing
  // damping above 1 slows the approach without introducing bounce.
  response: { damping: 1, eyes: 83, head: 222, neck: 280, torso: 338, shoulders: 390, hair: 300 },
  // Angular ranges in degrees. Each joint inherits the parent's translated
  // anchor, not its rotation. The head's bind pose already faces right.
  head: {
  sensitivity: 2.2,
  pivot: [631, 432, 48],
  left: 10,
  right: 8,
  up: 4.5,
  down: 5.2,
  roll: 0.65,
},

neck: {
  pivot: [641, 769, 50],
  influence: 1,
  yaw: 5.0,
  pitch: 2.3,
  roll: 0.55,
},

torso: {
  pivot: [640, 1180, 10],
  yaw: 2.2,
  pitch: 0.65,
  roll: 0.40,
},

shoulders: {
  left: [518, 796, 114],
  right: [762, 796, 114],
  influence: 1,
  yaw: 2.4,
  lift: 1.15,
  pitch: 0.55,
},
