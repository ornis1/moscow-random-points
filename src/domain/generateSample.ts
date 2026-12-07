import { findOkrug, unionBBox } from './geometry'
import type { Okrug, Point, Rng } from './types'

const ATTEMPTS_PER_POINT = 1000

/**
 * Rejection sampling: равномерные точки в общем bbox округов, промахи мимо
 * всех округов отбрасываются. Равномерность — по градусам, не по площади.
 */
export function generateSample(
  okrugs: readonly Okrug[],
  count: number,
  rng: Rng = Math.random,
): Point[] {
  const [minLng, minLat, maxLng, maxLat] = unionBBox(okrugs)
  const points: Point[] = []
  const maxAttempts = count * ATTEMPTS_PER_POINT
  for (let attempt = 0; attempt < maxAttempts && points.length < count; attempt++) {
    const lng = minLng + rng() * (maxLng - minLng)
    const lat = minLat + rng() * (maxLat - minLat)
    const okrug = findOkrug(okrugs, lng, lat)
    if (okrug) points.push({ lat, lng, okrugId: okrug.id })
  }
  if (points.length < count) throw new Error('generateSample: не удалось набрать точки')
  return points
}
