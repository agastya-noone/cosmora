import { createSeededRandom, hashString } from './seededRandom'
import type { Vec3 } from './types'

/**
 * Computes deterministic quadratic Bézier curve points between two 3D nodes.
 * Pure TypeScript — zero Three.js, React, or DOM imports.
 *
 * The perpendicular arc direction and restrained offset magnitude are derived
 * solely from `edgeId` so identical graphs always produce identical curves
 * without overlapping straight chords.
 */
export function computeEdgeCurvePoints(
  edgeId: string,
  start: Vec3,
  end: Vec3,
  segments = 10,
): Vec3[] {
  const safeSegments = Math.max(1, segments)
  const dx = end.x - start.x
  const dy = end.y - start.y
  const dz = end.z - start.z
  const dist = Math.hypot(dx, dy, dz)

  if (dist < 1e-5 || safeSegments === 1) {
    return [{ ...start }, { ...end }]
  }

  // Build an orthonormal perpendicular vector without relying on external math libraries.
  const ux = dx / dist
  const uy = dy / dist
  const uz = dz / dist

  const refX = Math.abs(uy) < 0.9 ? 0 : 1
  const refY = Math.abs(uy) < 0.9 ? 1 : 0
  const refZ = 0

  // cross(u, ref)
  let px = uy * refZ - uz * refY
  let py = uz * refX - ux * refZ
  let pz = ux * refY - uy * refX
  const pLen = Math.hypot(px, py, pz) || 1
  px /= pLen
  py /= pLen
  pz /= pLen

  // cross(u, p) for full 3D orbital variation around the chord.
  const qx = uy * pz - uz * py
  const qy = uz * px - ux * pz
  const qz = ux * py - uy * px

  const rng = createSeededRandom(hashString(edgeId))
  const angle = rng() * Math.PI * 2
  const arcMagnitude = Math.min(dist * 0.14, 6.5) * (0.55 + rng() * 0.45)

  const ox = (Math.cos(angle) * px + Math.sin(angle) * qx) * arcMagnitude
  const oy = (Math.cos(angle) * py + Math.sin(angle) * qy) * arcMagnitude
  const oz = (Math.cos(angle) * pz + Math.sin(angle) * qz) * arcMagnitude

  const cx = (start.x + end.x) * 0.5 + ox
  const cy = (start.y + end.y) * 0.5 + oy
  const cz = (start.z + end.z) * 0.5 + oz

  const points: Vec3[] = []
  for (let i = 0; i <= safeSegments; i++) {
    const t = i / safeSegments
    const inv = 1 - t
    points.push({
      x: inv * inv * start.x + 2 * inv * t * cx + t * t * end.x,
      y: inv * inv * start.y + 2 * inv * t * cy + t * t * end.y,
      z: inv * inv * start.z + 2 * inv * t * cz + t * t * end.z,
    })
  }
  return points
}
