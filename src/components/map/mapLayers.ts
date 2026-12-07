import L from 'leaflet'
import { HIDDEN_COLOR } from '../../domain/constants'
import type { Okrug, OkrugId, Point } from '../../domain/types'

/** Thin okrug outline; a hidden okrug is additionally muted with a grey fill (Q10). */
export function okrugBoundaryStyle(okrug: Okrug, hidden: boolean): L.PathOptions {
  return hidden
    ? { color: okrug.color, weight: 1, fillColor: HIDDEN_COLOR, fillOpacity: 0.45 }
    : { color: okrug.color, weight: 1, fillColor: okrug.color, fillOpacity: 0.05 }
}

/** Popup: okrug abbreviation and name, coordinates with 6 decimals (Q11). */
export function formatPopup(point: Point, okrug: Okrug): string {
  return `<b>${okrug.abbr}</b> — ${okrug.name}<br>${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}`
}

/** One circle marker per point, coloured like its okrug's pie sector (Q9). */
export function createPointLayer(
  points: readonly Point[],
  okrugsById: Readonly<Record<OkrugId, Okrug>>,
): L.LayerGroup {
  const group = L.layerGroup()
  for (const point of points) {
    const okrug = okrugsById[point.okrugId]
    L.circleMarker([point.lat, point.lng], {
      radius: 6,
      color: '#fff',
      weight: 1,
      fillColor: okrug.color,
      fillOpacity: 0.9,
      className: 'sample-point',
    })
      .bindPopup(formatPopup(point, okrug))
      .addTo(group)
  }
  return group
}
