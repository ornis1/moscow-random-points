import { describe, expect, it } from 'vitest'
import { generateSample } from './generateSample'
import { findOkrug, pointInPolygon } from './geometry'
import { squareOkrugs } from './__fixtures__/squareOkrugs'
import type { Okrug, PolygonRings, Rng } from './types'

/** Простой LCG (Numerical Recipes) → [0, 1). */
const lcg = (seed: number): Rng => {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

/** Дыра ZAO из фикстуры как самостоятельный полигон. */
const ZAO_HOLE: PolygonRings = [[[0.5, 2.5], [1.5, 2.5], [1.5, 3.5], [0.5, 3.5], [0.5, 2.5]]]

describe('generateSample', () => {
  it('returns exactly count points', () => {
    expect(generateSample(squareOkrugs, 100, lcg(1))).toHaveLength(100)
  })

  it('every point lies in its okrug', () => {
    for (const p of generateSample(squareOkrugs, 100, lcg(2))) {
      expect(findOkrug(squareOkrugs, p.lng, p.lat)?.id).toBe(p.okrugId)
    }
  })

  it('never puts points into a hole', () => {
    const zaoPoints = generateSample(squareOkrugs, 500, lcg(3)).filter((p) => p.okrugId === 'ZAO')
    expect(zaoPoints.length).toBeGreaterThan(0)
    for (const p of zaoPoints) {
      expect(pointInPolygon(p.lng, p.lat, ZAO_HOLE)).toBe(false)
    }
  })

  it('is deterministic with a seeded rng', () => {
    expect(generateSample(squareOkrugs, 50, lcg(42))).toEqual(
      generateSample(squareOkrugs, 50, lcg(42)),
    )
  })

  it('throws on empty okrug list', () => {
    expect(() => generateSample([], 1)).toThrow()
  })

  it('throws when attempts run out', () => {
    // Постоянный rng всегда даёт одну и ту же точку; при rng ≈ 1 прореживание
    // по широте отбрасывает её каждый раз, и генератор должен остановиться.
    expect(() => generateSample(squareOkrugs, 1, () => 0.999999)).toThrow(
      'не удалось набрать точки',
    )
  })

  it('shares follow okrug areas', () => {
    // CAO 1, SAO 1, ZAO 3 квадратных градуса у экватора → 0.2 / 0.2 / 0.6
    const sample = generateSample(squareOkrugs, 50_000, lcg(7))
    const share = (id: string) => sample.filter((p) => p.okrugId === id).length / sample.length
    expect(share('CAO')).toBeCloseTo(0.2, 2)
    expect(share('SAO')).toBeCloseTo(0.2, 2)
    expect(share('ZAO')).toBeCloseTo(0.6, 2)
  })

  it('is uniform on the sphere, not in degrees', () => {
    // Два квадрата 1°×1°: у экватора и на 60° с.ш. Площадь на сфере ∝ cos φ,
    // поэтому северный получает cos 60.5° / (cos 0.5° + cos 60.5°) ≈ 0.33 точек,
    // а равномерная выборка по градусам дала бы 0.5.
    const equator = { ...squareOkrugs[0], polygons: [[[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]]] } as Okrug
    const north = {
      ...squareOkrugs[1],
      polygons: [[[[0, 60], [1, 60], [1, 61], [0, 61], [0, 60]]]],
      bbox: [0, 60, 1, 61],
    } as Okrug
    const sample = generateSample([equator, north], 40_000, lcg(11))
    const northShare = sample.filter((p) => p.okrugId === north.id).length / sample.length
    const rad = Math.PI / 180
    const expected = Math.cos(60.5 * rad) / (Math.cos(0.5 * rad) + Math.cos(60.5 * rad))
    expect(Math.abs(northShare - expected)).toBeLessThan(0.01)
  })
})
