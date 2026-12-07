import type { BBox, Okrug, PolygonRings } from './types'

/**
 * Ray casting, even-odd по всем кольцам: внешнее кольцо и дыры считаются вместе,
 * поэтому точка внутри дыры оказывается снаружи. Кольца могут быть замкнуты или нет.
 */
export function pointInPolygon(lng: number, lat: number, polygon: PolygonRings): boolean {
  let inside = false
  for (const ring of polygon) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i]
      const [xj, yj] = ring[j]
      if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
        inside = !inside
      }
    }
  }
  return inside
}

/** Объединение bbox всех округов. */
export function unionBBox(okrugs: readonly Okrug[]): BBox {
  if (okrugs.length === 0) throw new Error('unionBBox: пустой список округов')
  let [minLng, minLat, maxLng, maxLat] = okrugs[0].bbox
  for (const { bbox } of okrugs) {
    minLng = Math.min(minLng, bbox[0])
    minLat = Math.min(minLat, bbox[1])
    maxLng = Math.max(maxLng, bbox[2])
    maxLat = Math.max(maxLat, bbox[3])
  }
  return [minLng, minLat, maxLng, maxLat]
}

function inBBox(lng: number, lat: number, [minLng, minLat, maxLng, maxLat]: BBox): boolean {
  return lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat
}

/** Первый округ, содержащий точку: отсев по bbox, затем проверка полигонов. */
export function findOkrug(okrugs: readonly Okrug[], lng: number, lat: number): Okrug | undefined {
  return okrugs.find(
    (okrug) =>
      inBBox(lng, lat, okrug.bbox) &&
      okrug.polygons.some((polygon) => pointInPolygon(lng, lat, polygon)),
  )
}
