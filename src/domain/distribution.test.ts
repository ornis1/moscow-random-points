import { describe, it, expect } from 'vitest'
import { computeDistribution } from './distribution'
import type { Okrug, OkrugId, Point } from './types'

function okrug(id: OkrugId, abbr: string): Okrug {
  return { id, abbr, name: abbr, color: '#000000', polygons: [], bbox: [0, 0, 1, 1] }
}

const okrugs: Okrug[] = [okrug('CAO', 'ЦАО'), okrug('SAO', 'САО'), okrug('ZAO', 'ЗАО')]

function point(okrugId: OkrugId): Point {
  return { lat: 55.75, lng: 37.62, okrugId }
}

describe('computeDistribution', () => {
  it('one entry per okrug in catalog order, zeros included', () => {
    const points = [point('ZAO'), point('CAO'), point('ZAO')]
    expect(computeDistribution(points, okrugs)).toEqual([
      { okrugId: 'CAO', count: 1 },
      { okrugId: 'SAO', count: 0 },
      { okrugId: 'ZAO', count: 2 },
    ])
  })

  it('counts sum to points length', () => {
    const points = [point('CAO'), point('SAO'), point('SAO'), point('ZAO'), point('CAO')]
    const total = computeDistribution(points, okrugs).reduce((sum, e) => sum + e.count, 0)
    expect(total).toBe(points.length)
  })
})
