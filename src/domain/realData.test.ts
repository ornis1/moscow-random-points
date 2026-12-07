import { describe, expect, it } from 'vitest'
import { SAMPLE_SIZE } from './constants'
import { generateSample } from './generateSample'
import { findOkrug } from './geometry'
import { OKRUGS } from './okrugs'
import type { OkrugId } from './types'

describe('real data', () => {
  it('real-data sample: exactly SAMPLE_SIZE points', () => {
    expect(generateSample(OKRUGS, SAMPLE_SIZE)).toHaveLength(SAMPLE_SIZE)
  })

  it('real-data sample: every point lies in its okrug', () => {
    for (let run = 0; run < 20; run++) {
      for (const { lng, lat, okrugId } of generateSample(OKRUGS, SAMPLE_SIZE)) {
        expect(findOkrug(OKRUGS, lng, lat)?.id).toBe(okrugId)
      }
    }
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
