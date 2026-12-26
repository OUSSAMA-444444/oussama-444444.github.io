// Calibration is in the uncropped WebP's pixels, +X right, +Y down, +Z forward.
// Left and right always mean the viewer's sides. Keep the two eyes paired.
export const portrait = {
  debug: false, // Development only. Also available with ?portraitDebug
  size: 1254,
  intensity: 1, // 0..1, scales voluntary motion
  pointer: {
    // Horizontal input spans socket centre to each hero edge. Vertical
    // reach stays relative to the uncropped portrait height.
    reachY: 0.69,
    // Normalized travel to ignore around rest and after quiet seconds.
    deadZone: 0.032, jitter: 0.024, quiet: 0.12,
    releaseAfter: 3.4, releaseDuration: 1.1, // seconds at a parked pointer
  },
  eyes: {
    // [iris x, y, radius, projected travel scale], [x0, y0, x1, y1] at lash corners
    left: { iris: [580.3, 345.6, 14.4, 1], corners: [544, 355.6, 604, 349] },
    right: { iris: [751.7, 336.1, 13, 0.96], corners: [710, 341, 768, 343.8] },
    // The photograph is already looking right and up. Only a narrow
    // crescent of sclera remains on those sides.
    sensitivity: 1, leftLimit: 14.5, rightLimit: 2.45, upLimit: 2.3, downLimit: 4.4,
    // Fraction of gaze command consumed by each degree of head rotation.
    counterYaw: 0.025, counterPitch: 0.042,
    // Dimensionless response gains before and after compensation.
    gain: 1.8, horizontal: 1.95, vertical: 1.55,
  },
  blink: {
    close: 82, hold: 27, open: 139, // milliseconds
    variation: 0.09, interval: [3.1, 6.9], first: [2.8, 3.9], // seconds
    doubleChance: 0.055, gap: [0.13, 0.23],
    lowerShare: 0.12,
  },
  // Approximate ms to 80% of a step at critical damping. Increasing
  // damping above 1 slows the approach without introducing bounce.
  response: { damping: 1, eyes: 70, head: 160, neck: 220, shoulders: 300, torso: 380, hair: 300 },
  // All angles (including shoulder lift) are absolute degrees from the
  // photograph. Pivot locations are in the same XYZ space as the mesh.
  head: {
    pivot: [631, 432, 48],
    left: 10, right: 8, up: 4.5, down: 5.2, roll: 0.65,
    // Sensitivity shapes horizontal response within the degree limits.
    // centreGain blends quadratic travel (0) into linear travel (1).
    sensitivity: 2.2, centreGain: 0.36, pitchGain: 1.8, centrePitch: 0.32,
    // Keep most of the yaw at corners and ease back on simultaneous pitch.
    cornerYawLoss: 0.06, cornerPitchLoss: 0.22,
  },
  neck: { pivot: [641, 769, 50], influence: 1, yaw: 5, pitch: 2.3, roll: 0.55 },
  torso: {
    pivot: [640, 1180, 10], yaw: 2.2, pitch: 0.65, roll: 0.40,
    // Fraction of horizontal reach where the chest and clavicles start
    // and finish engaging. The photographed shoulders already face right.
    start: 0.1, fullLeft: 0.61, fullRight: 0.88,
  },
  shoulders: {
    left: [518, 796, 114], right: [762, 796, 114],
    influence: 1, yaw: 2.4, lift: 1.15, pitch: 0.55,
  },
  // Preserve central depth detail, relax it towards the ears. Blend
  // distances below the jaw and the dome depth are in source pixels.
  mesh: {
    centreX: 653, innerRadius: 55, outerRadius: 164,
    centralRelief: 0.62, outerRelief: 0.38, domeDepth: 157,
    skullBlend: 136, depthBlend: 143,
  },
}
