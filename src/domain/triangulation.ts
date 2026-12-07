import earcut from 'earcut'
import type { LngLat, Okrug } from './types'

/**
 * Москва как набор треугольников: каждый АО разбит earcut'ом (Mapbox) на
 * треугольники, у каждого известны округ и накопленная площадь. Площади
 * считаются в квадратных градусах; поправку на сферу делает генератор.
 */
export interface TriangleIndex {
  /** [ax, ay, bx, by, cx, cy] на треугольник, [lng, lat] в градусах */
  coords: Float64Array
  /** индекс АО в исходном массиве okrugs для каждого треугольника */
  okrugIndex: Uint16Array
  /** cumulativeArea[t] = сумма площадей треугольников 0..t */
  cumulativeArea: Float64Array
  totalArea: number
}

const cache = new WeakMap<readonly Okrug[], TriangleIndex>()

/** Строит индекс один раз на массив округов (≈ 0,4 мс для Москвы) и кэширует его. */
export function buildTriangleIndex(okrugs: readonly Okrug[]): TriangleIndex {
  const cached = cache.get(okrugs)
  if (cached) return cached

  const coords: number[] = []
  const owners: number[] = []
  okrugs.forEach((okrug, okrugIdx) => {
    for (const rings of okrug.polygons) {
      const flat: number[] = []
      const holes: number[] = []
      rings.forEach((ring, r) => {
        if (r > 0) holes.push(flat.length / 2)
        // GeoJSON замыкает кольцо повтором первой вершины — earcut она не нужна
        const open = ring.length > 1 && sameVertex(ring[0], ring[ring.length - 1]) ? ring.slice(0, -1) : ring
        for (const [lng, lat] of open) flat.push(lng, lat)
      })
      const triangles = earcut(flat, holes)
      for (let i = 0; i < triangles.length; i += 3) {
        for (let k = 0; k < 3; k++) coords.push(flat[triangles[i + k] * 2], flat[triangles[i + k] * 2 + 1])
        owners.push(okrugIdx)
      }
    }
  })

  const count = owners.length
  const cumulativeArea = new Float64Array(count)
  let totalArea = 0
  for (let t = 0; t < count; t++) {
    const [ax, ay, bx, by, cx, cy] = coords.slice(t * 6, t * 6 + 6)
    totalArea += Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2
    cumulativeArea[t] = totalArea
  }
  if (!(totalArea > 0)) throw new Error('buildTriangleIndex: у округов нет площади')

  const index: TriangleIndex = {
    coords: Float64Array.from(coords),
    okrugIndex: Uint16Array.from(owners),
    cumulativeArea,
    totalArea,
  }
  cache.set(okrugs, index)
  return index
}

/**
 * Треугольник, на который приходится точка u ∈ [0, totalArea) оси накопленной
 * площади: вероятность выбора треугольника пропорциональна его площади.
 * Бинарный поиск, O(log T).
 */
export function pickTriangle(index: TriangleIndex, u: number): number {
  const { cumulativeArea } = index
  let lo = 0
  let hi = cumulativeArea.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (cumulativeArea[mid] > u) hi = mid
    else lo = mid + 1
  }
  return lo
}

/**
 * Равномерная точка в треугольнике t: P = A + r1·(B − A) + r2·(C − A).
 * Пары с r1 + r2 > 1 попадают в «отражённую» половину параллелограмма и
 * отражаются обратно (Turk, Graphics Gems, 1990), так что ни одна пара не теряется.
 */
export function pointInTriangle(index: TriangleIndex, t: number, r1: number, r2: number): LngLat {
  if (r1 + r2 > 1) {
    r1 = 1 - r1
    r2 = 1 - r2
  }
  const c = index.coords
  const o = t * 6
  const [ax, ay] = [c[o], c[o + 1]]
  return [ax + r1 * (c[o + 2] - ax) + r2 * (c[o + 4] - ax), ay + r1 * (c[o + 3] - ay) + r2 * (c[o + 5] - ay)]
}

function sameVertex(a: LngLat, b: LngLat): boolean {
  return a[0] === b[0] && a[1] === b[1]
}
