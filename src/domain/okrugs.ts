import geoJson from '../data/moscow-okrugs.geo.json'
import type { BBox, LngLat, Okrug, OkrugId, PolygonRings } from './types'

type OkrugGeometry =
  | { type: 'Polygon'; coordinates: number[][][] }
  | { type: 'MultiPolygon'; coordinates: number[][][][] }

interface OkrugFeature {
  properties: { osm_id: number; name: string };
  geometry: OkrugGeometry;
}

interface CatalogEntry {
  id: OkrugId;
  abbr: string;
  osmId: number;
  color: string;
}

/** Порядок записей = порядок OKRUGS = порядок секторов диаграммы. */
const CATALOG: readonly CatalogEntry[] = [
  { id: 'CAO', abbr: 'ЦАО', osmId: 2162196, color: '#d62728' },
  { id: 'SAO', abbr: 'САО', osmId: 162903, color: '#1f77b4' },
  { id: 'SVAO', abbr: 'СВАО', osmId: 1252558, color: '#ff7f0e' },
  { id: 'VAO', abbr: 'ВАО', osmId: 1320234, color: '#2ca02c' },
  { id: 'YUVAO', abbr: 'ЮВАО', osmId: 1278703, color: '#9467bd' },
  { id: 'YUAO', abbr: 'ЮАО', osmId: 1282181, color: '#8c564b' },
  { id: 'YUZAO', abbr: 'ЮЗАО', osmId: 1304596, color: '#e377c2' },
  { id: 'ZAO', abbr: 'ЗАО', osmId: 226149, color: '#17becf' },
  { id: 'SZAO', abbr: 'СЗАО', osmId: 446092, color: '#bcbd22' },
  { id: 'ZELAO', abbr: 'ЗелАО', osmId: 1320358, color: '#393b79' },
  { id: 'NAO', abbr: 'НАО', osmId: 2263058, color: '#ad494a' },
  { id: 'TAO', abbr: 'ТАО', osmId: 2263059, color: '#637939' },
]

const features = geoJson.features as OkrugFeature[]

function toPolygons(geometry: OkrugGeometry): PolygonRings[] {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  return polygons.map(rings => rings.map(ring => ring.map(([lng, lat]) => [lng, lat] as LngLat)))
}

function computeBBox(polygons: PolygonRings[]): BBox {
  let minLng = Infinity
  let minLat = Infinity
  let maxLng = -Infinity
  let maxLat = -Infinity
  for (const polygon of polygons) {
    for (const ring of polygon) {
      for (const [lng, lat] of ring) {
        if (lng < minLng) minLng = lng
        if (lat < minLat) minLat = lat
        if (lng > maxLng) maxLng = lng
        if (lat > maxLat) maxLat = lat
      }
    }
  }
  return [minLng, minLat, maxLng, maxLat]
}

function buildOkrug(entry: CatalogEntry): Okrug {
  const feature = features.find(f => f.properties.osm_id === entry.osmId)
  if (!feature) {
    throw new Error(`Okrug ${entry.id}: osm_id ${entry.osmId} not found in moscow-okrugs.geo.json`)
  }
  const polygons = toPolygons(feature.geometry)
  return {
    id: entry.id,
    abbr: entry.abbr,
    name: feature.properties.name,
    color: entry.color,
    polygons,
    bbox: computeBBox(polygons),
  }
}

export const OKRUGS: readonly Okrug[] = CATALOG.map(buildOkrug)

export const OKRUGS_BY_ID: Readonly<Record<OkrugId, Okrug>> = Object.fromEntries(
  OKRUGS.map(okrug => [okrug.id, okrug]),
) as Record<OkrugId, Okrug>
