import { describe, expect, it } from 'vitest'
import { SAMPLE_SIZE } from './constants'
import { generateSample } from './generateSample'
import { findOkrug, pointInPolygon } from './geometry'
import { OKRUGS, OKRUGS_BY_ID } from './okrugs'
import type { OkrugId, PolygonRings } from './types'

/**
 * Площадь полигона на сфере с точностью до множителя R²·π/180: формула шнурования
 * в равновеликой проекции (lng, sin lat). Считается независимо от триангуляции.
 */
function sphericalArea(polygon: PolygonRings): number {
  const rad = Math.PI / 180
  return polygon.reduce((sum, ring, i) => {
    let twice = 0
    for (let k = 0, j = ring.length - 1; k < ring.length; j = k++) {
      twice += ring[j][0] * Math.sin(ring[k][1] * rad) - ring[k][0] * Math.sin(ring[j][1] * rad)
    }
    const area = Math.abs(twice) / 2
    return i === 0 ? sum + area : sum - area
  }, 0)
}

describe('real data', () => {
  it('real-data sample: exactly SAMPLE_SIZE points', () => {
    expect(generateSample(OKRUGS, SAMPLE_SIZE)).toHaveLength(SAMPLE_SIZE)
  })

  it('real-data sample: every point lies in its okrug', () => {
    // Проверяем принадлежность собственному АО, а не findOkrug: соседние АО упрощены
    // независимо и местами перекрываются (≈ 0,44 км²), там findOkrug вернёт первого по каталогу.
    for (let run = 0; run < 20; run++) {
      for (const { lng, lat, okrugId } of generateSample(OKRUGS, SAMPLE_SIZE)) {
        const own = OKRUGS_BY_ID[okrugId].polygons.some((p) => pointInPolygon(lng, lat, p))
        expect(own, `${okrugId} ${lat},${lng}`).toBe(true)
      }
    }
  })

  it('real-data shares match okrug areas on the sphere', () => {
    const N = 100_000
    const areas = OKRUGS.map((o) => o.polygons.reduce((s, p) => s + sphericalArea(p), 0))
    const total = areas.reduce((a, b) => a + b, 0)
    const counts = new Map<OkrugId, number>()
    for (const p of generateSample(OKRUGS, N)) counts.set(p.okrugId, (counts.get(p.okrugId) ?? 0) + 1)
    OKRUGS.forEach((okrug, i) => {
      const share = (counts.get(okrug.id) ?? 0) / N
      expect(Math.abs(share - areas[i] / total), okrug.id).toBeLessThan(0.005)
    })
  })

  it.each<[string, number, number, OkrugId]>([
    ['Кремль', 37.6176, 55.752, 'CAO'],
    ['Зеленоград', 37.1944, 55.9825, 'ZELAO'],
    ['Троицк', 37.3053, 55.4847, 'TAO'],
    ['Коммунарка', 37.4889, 55.5694, 'NAO'],
    ['Тушино', 37.44, 55.827, 'SZAO'],
  ])('landmarks resolve to the right okrug: %s', (_name, lng, lat, id) => {
    expect(findOkrug(OKRUGS, lng, lat)?.id).toBe(id)
  })
})
