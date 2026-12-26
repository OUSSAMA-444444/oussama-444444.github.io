// Photo coordinates in pixels, +Y down, +Z towards the camera.
// Each joint has an absolute orientation. Attach its pivot to the parent,
// so turning the chest carries the neck without adding to the head angle.
import { portrait } from './portrait-config.js'

const { torso, neck, head: skull, shoulders: arms } = portrait
const scale = Math.PI / 180

// Signed, unit-range inputs. Eye compensation and the matrices must
// agree on the physical angles, including the asymmetric limits.
export const yawDegrees = x => x * (x < 0 ? skull.left : skull.right)
export const pitchDegrees = y => y * (y < 0 ? skull.up : skull.down)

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
  return ({ hx, hy, nx, ny, tx, ty, shoulders, shoulderPitch }) => {
    const n = neck.influence * scale
    const a = arms.influence * scale
    joint(ribs, null, torso.pivot, torso.yaw * tx * scale, torso.pitch * ty * scale, torso.roll * tx * scale)
    joint(spine, ribs, neck.pivot, neck.yaw * nx * n, neck.pitch * ny * n, neck.roll * nx * n)
    joint(head, spine, skull.pivot, yawDegrees(hx) * scale, pitchDegrees(hy) * scale, skull.roll * hx * scale)
    const yaw = arms.yaw * shoulders * a
    const lift = arms.lift * shoulders * a
    joint(l, ribs, arms.left, yaw, arms.pitch * shoulderPitch * a, lift)
    joint(r, ribs, arms.right, yaw, arms.pitch * shoulderPitch * a, lift)
    return matrices
  }
}
