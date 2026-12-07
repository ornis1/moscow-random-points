import { describe, expect, it } from 'vitest'
import { HIDDEN_COLOR } from './constants'
import { OKRUGS, OKRUGS_BY_ID } from './okrugs'

const MOSCOW_BOUNDS = { minLng: 36.7, minLat: 55.1, maxLng: 38.0, maxLat: 56.1 }

describe('okrug catalog', () => {
  it('has 12 okrugs with unique ids, abbrs and colors', () => {
    expect(OKRUGS.length).toBe(12)
    expect(new Set(OKRUGS.map(o => o.id)).size).toBe(12)
    expect(new Set(OKRUGS.map(o => o.abbr)).size).toBe(12)
    expect(new Set(OKRUGS.map(o => o.color)).size).toBe(12)
  })

  it('ids follow catalog order', () => {
    expect(OKRUGS.map(o => o.id)).toEqual([
      'CAO', 'SAO', 'SVAO', 'VAO', 'YUVAO', 'YUAO',
      'YUZAO', 'ZAO', 'SZAO', 'ZELAO', 'NAO', 'TAO',
    ])
  })

  it('every okrug has polygons and a bbox inside Moscow', () => {
    for (const okrug of OKRUGS) {
      expect(okrug.polygons.length, okrug.id).toBeGreaterThanOrEqual(1)
      for (const polygon of okrug.polygons) {
        for (const ring of polygon) {
          expect(ring.length, okrug.id).toBeGreaterThanOrEqual(4)
        }
      }
      const [minLng, minLat, maxLng, maxLat] = okrug.bbox
      expect(minLng, okrug.id).toBeGreaterThanOrEqual(MOSCOW_BOUNDS.minLng)
      expect(minLat, okrug.id).toBeGreaterThanOrEqual(MOSCOW_BOUNDS.minLat)
      expect(maxLng, okrug.id).toBeLessThanOrEqual(MOSCOW_BOUNDS.maxLng)
      expect(maxLat, okrug.id).toBeLessThanOrEqual(MOSCOW_BOUNDS.maxLat)
      expect(minLng, okrug.id).toBeLessThan(maxLng)
      expect(minLat, okrug.id).toBeLessThan(maxLat)
    }
  })

  it('no okrug uses the hidden colour', () => {
    for (const okrug of OKRUGS) {
      expect(okrug.color.toLowerCase()).not.toBe(HIDDEN_COLOR.toLowerCase())
    }
  })

  it('OKRUGS_BY_ID maps id to okrug', () => {
    expect(OKRUGS_BY_ID.CAO.abbr).toBe('ЦАО')
    for (const okrug of OKRUGS) {
      expect(OKRUGS_BY_ID[okrug.id]).toBe(okrug)
    }
  })
})
