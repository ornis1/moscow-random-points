import { describe, expect, it } from 'vitest'
import L from 'leaflet'
import { HIDDEN_COLOR } from '../../domain/constants'
import type { Okrug, OkrugId, Point } from '../../domain/types'
import { createPointLayer, formatPopup, HIDDEN_COLOR_STROKE, okrugBoundaryStyle } from './mapLayers'

const cao: Okrug = {
  id: 'CAO',
  abbr: 'ЦАО',
  name: 'Центральный административный округ',
  color: '#e6194b',
  polygons: [[[[37.5, 55.7], [37.7, 55.7], [37.7, 55.8], [37.5, 55.8], [37.5, 55.7]]]],
  bbox: [37.5, 55.7, 37.7, 55.8],
}

const sao: Okrug = {
  id: 'SAO',
  abbr: 'САО',
  name: 'Северный административный округ',
  color: '#3cb44b',
  polygons: [[[[37.4, 55.8], [37.6, 55.8], [37.6, 55.9], [37.4, 55.9], [37.4, 55.8]]]],
  bbox: [37.4, 55.8, 37.6, 55.9],
}

// The fixture covers only two okrugs; the helpers look up just the ids present in the points.
const okrugsById = { CAO: cao, SAO: sao } as Readonly<Record<OkrugId, Okrug>>

const points: Point[] = [
  { lat: 55.75, lng: 37.6, okrugId: 'CAO' },
  { lat: 55.76, lng: 37.61, okrugId: 'CAO' },
  { lat: 55.85, lng: 37.5, okrugId: 'SAO' },
]

describe('okrugBoundaryStyle', () => {
  it('visible okrug boundary uses okrug colour fill', () => {
    expect(okrugBoundaryStyle(cao, false)).toEqual({
      color: cao.color,
      weight: 2,
      opacity: 0.9,
      dashArray: '',
      fillColor: cao.color,
      fillOpacity: 0.25,
    })
  })

  it('visible style clears the dash pattern, so un-hiding restores a solid outline', () => {
    // Leaflet setStyle merges options; a missing dashArray would keep the hidden dashes.
    const polygon = L.polygon([[55.7, 37.5], [55.8, 37.6], [55.7, 37.7]])
    polygon.setStyle(okrugBoundaryStyle(cao, true))
    polygon.setStyle(okrugBoundaryStyle(cao, false))
    expect(polygon.options.dashArray).toBeFalsy()
  })

  it('hidden okrug boundary uses HIDDEN_COLOR fill', () => {
    expect(okrugBoundaryStyle(cao, true)).toEqual({
      color: HIDDEN_COLOR_STROKE,
      weight: 1.5,
      opacity: 0.9,
      dashArray: '6 4',
      fillColor: HIDDEN_COLOR,
      fillOpacity: 0.75,
    })
  })
})

describe('formatPopup', () => {
  it('popup shows abbr, name and 6-decimal coordinates', () => {
    const html = formatPopup({ lat: 55.7520001, lng: 37.6175, okrugId: 'CAO' }, cao)
    expect(html).toContain('ЦАО')
    expect(html).toContain(cao.name)
    expect(html).toContain('55.752000, 37.617500')
  })
})

describe('createPointLayer', () => {
  it('point layer has one marker per point', () => {
    expect(createPointLayer(points, okrugsById).getLayers()).toHaveLength(3)
  })

  it('markers are coloured by okrug and tagged sample-point', () => {
    const markers = createPointLayer(points, okrugsById).getLayers() as L.CircleMarker[]
    markers.forEach((marker, i) => {
      expect(marker).toBeInstanceOf(L.CircleMarker)
      expect(marker.options.fillColor).toBe(okrugsById[points[i].okrugId].color)
      expect(marker.options.className).toBe('sample-point')
    })
  })

  it('markers sit at [lat, lng] and carry the popup', () => {
    const [marker] = createPointLayer(points, okrugsById).getLayers() as L.CircleMarker[]
    expect(marker.getLatLng()).toEqual(L.latLng(points[0].lat, points[0].lng))
    expect(marker.getPopup()?.getContent()).toBe(formatPopup(points[0], cao))
  })
})
