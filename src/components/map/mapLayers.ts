import L from 'leaflet'
import type { Okrug, OkrugId, Point } from '../../domain/types'

/**
 * A visible okrug is tinted with its own colour. A hidden one keeps its colour but
 * gets a dashed outline and an almost transparent fill, so toggling a sector
 * visibly changes the area and every okrug stays recognisable (Q10).
 * dashArray is always set: Leaflet setStyle merges options, so a missing value
 * would keep the dashes after the okrug is shown again.
 */
export function okrugBoundaryStyle(okrug: Okrug, hidden: boolean): L.PathOptions {
  return hidden
    ? {
        color: okrug.color,
        weight: 3,
        opacity: 0.6,
        dashArray: '6 6',
        fillColor: okrug.color,
        fillOpacity: 0.05,
      }
    : {
        color: okrug.color,
        weight: 3,
        opacity: 0.9,
        dashArray: '',
        fillColor: okrug.color,
        fillOpacity: 0.3,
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
