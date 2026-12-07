import { describe, expect, it } from 'vitest'
import { generateSample } from './generateSample'
import { findOkrug, pointInPolygon } from './geometry'
import { squareOkrugs } from './__fixtures__/squareOkrugs'
import type { PolygonRings, Rng } from './types'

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
    // rng 0.7 → (1.4, 2.8): строго внутри дыры ZAO, ни в одном округе.
    // 0.75 из плана даёт (1.5, 3) — ровно на ребре дыры, где ray casting
    // относит точку к ZAO, поэтому граница здесь не используется.
    expect(() => generateSample(squareOkrugs, 1, () => 0.7)).toThrow('не удалось набрать точки')
  })
})
