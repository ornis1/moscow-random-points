import { unionBBox } from './geometry'
import { buildTriangleIndex, pickTriangle, pointInTriangle } from './triangulation'
import type { Okrug, Point, Rng } from './types'

const ATTEMPTS_PER_POINT = 1000
const RAD = Math.PI / 180

/**
 * Равномерная по площади выборка точек внутри округов — так же, как
 * `randomPointsInPolygon` в QGIS:
 * 1. округа один раз разбиваются на треугольники (earcut);
 * 2. треугольник выбирается с вероятностью, пропорциональной его площади;
 * 3. точка внутри треугольника берётся по точной формуле, без промахов.
 * Округ точки известен по построению, проверка «точка в полигоне» не нужна.
 *
 * Треугольники заданы в градусах, а градус долготы на сфере тем короче, чем
 * дальше от экватора, поэтому точка принимается с вероятностью cos φ / cos φ₀
 * (φ₀ — ближайшая к экватору широта округов). Для Москвы отбрасывается ≈ 1%
 * точек, зато выборка равномерна на сфере, а не по градусам.
 */
export function generateSample(
  okrugs: readonly Okrug[],
  count: number,
  rng: Rng = Math.random,
): Point[] {
  const [, minLat, , maxLat] = unionBBox(okrugs)
  const index = buildTriangleIndex(okrugs)
  const cosMax = minLat <= 0 && maxLat >= 0 ? 1 : Math.cos(Math.min(Math.abs(minLat), Math.abs(maxLat)) * RAD)

  const points: Point[] = []
  const maxAttempts = count * ATTEMPTS_PER_POINT
  for (let attempt = 0; attempt < maxAttempts && points.length < count; attempt++) {
    const t = pickTriangle(index, rng() * index.totalArea)
    const [lng, lat] = pointInTriangle(index, t, rng(), rng())
    if (rng() * cosMax > Math.cos(lat * RAD)) continue
    points.push({ lat, lng, okrugId: okrugs[index.okrugIndex[t]].id })
  }
  if (points.length < count) throw new Error('generateSample: не удалось набрать точки')
  return points
}
