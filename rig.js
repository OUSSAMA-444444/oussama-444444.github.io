// Photo coordinates in pixels, +Y down, +Z towards the camera.
// Each joint has an absolute orientation. Attach its pivot to the parent,
// so turning the chest carries the neck without adding to the head angle.
const rad = Math.PI / 180
const chest = [640, 1180, 10]
const neck = [641, 769, 50]
const skull = [631, 432, 48]
const left = [518, 796, 114]
const right = [762, 796, 114]

function joint(out, parent, pivot, yaw, pitch, roll) {
  const [x, y, z] = pivot
  const cy = Math.cos(yaw), sy = Math.sin(yaw)
  const cp = Math.cos(pitch), sp = Math.sin(pitch)
  const cr = Math.cos(roll), sr = Math.sin(roll)
  // Column-major, yaw then pitch then roll.
  out[0] = cr * cy + sr * sp * sy
  out[1] = sr * cy - cr * sp * sy
  out[2] = -cp * sy
  out[4] = -sr * cp
  out[5] = cr * cp
  out[6] = -sp
  out[8] = cr * sy - sr * sp * cy
  out[9] = sr * sy + cr * sp * cy
  out[10] = cp * cy
  for (let i = 0; i < 3; i++) {
    const anchor = parent
      ? parent[i] * x + parent[i + 4] * y + parent[i + 8] * z + parent[i + 12]
      : pivot[i]
    out[i + 12] = anchor - (out[i] * x + out[i + 4] * y + out[i + 8] * z)
  }
  out[15] = 1
}

// Keep all five joints in one reusable array for a single uniform upload.
export function createRig() {
  const matrices = new Float32Array(80)
  const [ribs, spine, head, l, r] = Array.from({ length: 5 }, (_, i) =>
    matrices.subarray(16 * i, 16 * (i + 1)))
  // The input springs reach 0.88 at full horizontal or vertical travel.
  const scale = rad / 0.88
  return ({ hx, hy, nx, ny, tx, ty, shoulders }) => {
    joint(ribs, null, chest, 1.9 * tx * scale, 0.55 * ty * scale, 0.46 * tx * scale)
    joint(spine, ribs, neck, 3.8 * nx * scale, 1.8 * ny * scale, 0.62 * nx * scale)
    // The original pose already faces slightly right and up. There is
    // less texture to reveal on the far cheek when turning further right.
    joint(head, spine, skull, (hx < 0 ? 7.8 : 5.1) * hx * scale,
      (hy < 0 ? 3.8 : 5) * hy * scale, (hx < 0 ? -0.88 : 0.35) * hx * scale)
    const yaw = 2.04 * shoulders * scale
    const lift = 2.13 * shoulders * scale
    joint(l, ribs, left, yaw, 0.48 * ty * scale, lift)
    joint(r, ribs, right, yaw, 0.48 * ty * scale, lift)
    return matrices
  }
}
