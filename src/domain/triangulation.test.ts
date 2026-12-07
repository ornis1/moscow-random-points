import { describe, expect, it } from 'vitest'
import { buildTriangleIndex, pickTriangle, pointInTriangle } from './triangulation'
import { pointInPolygon } from './geometry'
import { OKRUGS } from './okrugs'
import { squareOkrugs } from './__fixtures__/squareOkrugs'
import type { PolygonRings } from './types'

/** Площадь полигона с дырами по формуле шнурования, в квадратных градусах. */
function shoelaceArea(polygon: PolygonRings): number {
  return polygon.reduce((sum, ring, i) => {
    let twice = 0
    for (let k = 0, j = ring.length - 1; k < ring.length; j = k++) {
      twice += ring[j][0] * ring[k][1] - ring[k][0] * ring[j][1]
    }
    const area = Math.abs(twice) / 2
    return i === 0 ? sum + area : sum - area
  }, 0)
}

describe('buildTriangleIndex', () => {
  it('covers the fixture area exactly, holes excluded', () => {
    // CAO 1 + SAO 1 + ZAO (2×2 − дыра 1×1) = 5
    expect(buildTriangleIndex(squareOkrugs).totalArea).toBeCloseTo(5, 12)
  })

  it('cumulative areas are increasing and end at totalArea', () => {
    const { cumulativeArea, totalArea } = buildTriangleIndex(squareOkrugs)
    for (let t = 1; t < cumulativeArea.length; t++) {
      expect(cumulativeArea[t]).toBeGreaterThan(cumulativeArea[t - 1])
    }
    expect(cumulativeArea[cumulativeArea.length - 1]).toBe(totalArea)
  })

  it('real data: triangles of every okrug add up to its polygon area', () => {
    const index = buildTriangleIndex(OKRUGS)
    const byOkrug = new Float64Array(OKRUGS.length)
    for (let t = 0; t < index.okrugIndex.length; t++) {
      const prev = t === 0 ? 0 : index.cumulativeArea[t - 1]
      byOkrug[index.okrugIndex[t]] += index.cumulativeArea[t] - prev
    }
    OKRUGS.forEach((okrug, i) => {
      const expected = okrug.polygons.reduce((s, p) => s + shoelaceArea(p), 0)
      expect(Math.abs(byOkrug[i] - expected) / expected, okrug.id).toBeLessThan(1e-9)
    })
  })

  it('is memoised per okrugs array', () => {
    expect(buildTriangleIndex(squareOkrugs)).toBe(buildTriangleIndex(squareOkrugs))
  })

  it('throws when okrugs have no area', () => {
    expect(() => buildTriangleIndex([])).toThrow()
  })
})

describe('pickTriangle', () => {
  it('maps the area axis onto triangles by cumulative area', () => {
    const index = buildTriangleIndex(squareOkrugs)
    const last = index.cumulativeArea.length - 1
    expect(pickTriangle(index, 0)).toBe(0)
    expect(pickTriangle(index, index.totalArea * (1 - 1e-12))).toBe(last)
    for (let t = 1; t <= last; t++) {
      // точка чуть правее границы t−1|t принадлежит треугольнику t
      expect(pickTriangle(index, index.cumulativeArea[t - 1] + 1e-12)).toBe(t)
    }
  })
})

describe('pointInTriangle', () => {
  it('maps r1 = r2 = 0 to the first vertex', () => {
    const index = buildTriangleIndex(squareOkrugs)
    expect(pointInTriangle(index, 0, 0, 0)).toEqual([index.coords[0], index.coords[1]])
  })

  it('always lands inside the triangle, including the reflected half', () => {
    const index = buildTriangleIndex(squareOkrugs)
    const c = index.coords
    const triangle: PolygonRings = [[[c[0], c[1]], [c[2], c[3]], [c[4], c[5]]]]
    for (let i = 0.05; i < 1; i += 0.1) {
      for (let j = 0.05; j < 1; j += 0.1) {
        const [lng, lat] = pointInTriangle(index, 0, i, j)
        expect(pointInPolygon(lng, lat, triangle), `${i},${j}`).toBe(true)
      }
    }
  })
})
