import { describe, expect, it } from 'vitest'
import { findOkrug, pointInPolygon, unionBBox } from './geometry'
import { squareOkrugs } from './__fixtures__/squareOkrugs'
import type { OkrugId } from './types'

const polygonOf = (id: OkrugId) => {
  const okrug = squareOkrugs.find((o) => o.id === id)
  if (!okrug) throw new Error(`no fixture okrug ${id}`)
  return okrug.polygons[0]
}
const cao = polygonOf('CAO')
const zao = polygonOf('ZAO')

describe('pointInPolygon', () => {
  it('inside square', () => {
    expect(pointInPolygon(0.5, 0.5, cao)).toBe(true)
  })

  it('outside square', () => {
    expect(pointInPolygon(1.5, 0.5, cao)).toBe(false)
  })

  it('inside hole is outside', () => {
    expect(pointInPolygon(1, 3, zao)).toBe(false)
  })

  it('between hole and outer ring is inside', () => {
    expect(pointInPolygon(0.25, 3, zao)).toBe(true)
  })
})

describe('findOkrug', () => {
  it('returns the okrug containing the point', () => {
    expect(findOkrug(squareOkrugs, 1.5, 0.5)?.id).toBe('SAO')
  })

  it('returns undefined outside all okrugs', () => {
    expect(findOkrug(squareOkrugs, 5, 5)).toBeUndefined()
  })
})

describe('unionBBox', () => {
  it('unionBBox spans all okrugs', () => {
    expect(unionBBox(squareOkrugs)).toEqual([0, 0, 2, 4])
  })

  it('throws on empty list', () => {
    expect(() => unionBBox([])).toThrow()
  })
})
