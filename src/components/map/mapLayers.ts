import L from 'leaflet'
import { HIDDEN_COLOR } from '../../domain/constants'
import type { Okrug, OkrugId, Point } from '../../domain/types'

/** Outline of a hidden okrug: darker than the fill so the border stays readable. */
export const HIDDEN_COLOR_STROKE = '#8c8c8c'

/**
 * A visible okrug is tinted with its own colour; a hidden one becomes a dense grey
 * patch with a dashed outline, so toggling a sector visibly changes the area (Q10).
 */
export function okrugBoundaryStyle(okrug: Okrug, hidden: boolean): L.PathOptions {
  return hidden
    ? {
        color: HIDDEN_COLOR_STROKE,
        weight: 1.5,
        opacity: 0.9,
        dashArray: '6 4',
        fillColor: HIDDEN_COLOR,
        fillOpacity: 0.75,
      }
    : {
        color: okrug.color,
        weight: 2,
        opacity: 0.9,
        dashArray: '', // setStyle merges options: clear the hidden dashes explicitly
        fillColor: okrug.color,
        fillOpacity: 0.25,
      }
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
