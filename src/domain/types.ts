export type OkrugId =
  | 'CAO' | 'SAO' | 'SVAO' | 'VAO' | 'YUVAO' | 'YUAO'
  | 'YUZAO' | 'ZAO' | 'SZAO' | 'ZELAO' | 'NAO' | 'TAO';

/** [lng, lat] — порядок GeoJSON */
export type LngLat = [lng: number, lat: number];
/** Внешнее кольцо + дыры */
export type PolygonRings = LngLat[][];
/** [minLng, minLat, maxLng, maxLat] */
export type BBox = [number, number, number, number];

export interface Okrug {
  id: OkrugId;
  abbr: string;      // 'ЦАО'
  name: string;      // 'Центральный административный округ'
  color: string;     // '#rrggbb'
  polygons: PolygonRings[];
  bbox: BBox;
}

export interface Point {
  lat: number;
  lng: number;
  okrugId: OkrugId;
}

export interface DistributionEntry {
  okrugId: OkrugId;
  count: number;
}

export type Rng = () => number;
export type GenerateSample = (okrugs: readonly Okrug[], count: number) => Point[];
