import { describe, it, expect, vi } from 'vitest'
import { useMoscowSample } from './useMoscowSample'
import { SAMPLE_SIZE } from '../domain/constants'
import type { GenerateSample, Okrug, OkrugId, Point } from '../domain/types'

function okrug(id: OkrugId, abbr: string): Okrug {
  return { id, abbr, name: abbr, color: '#000000', polygons: [], bbox: [0, 0, 1, 1] }
}

const okrugs: Okrug[] = [okrug('CAO', 'ЦАО'), okrug('SAO', 'САО'), okrug('ZAO', 'ЗАО')]

function point(okrugId: OkrugId, n = 0): Point {
  return { lat: 55.7 + n / 1000, lng: 37.6 + n / 1000, okrugId }
}

const sampleWithCao: Point[] = [point('CAO', 1), point('SAO', 2), point('CAO', 3), point('ZAO', 4)]
const sampleWithCao2: Point[] = [point('CAO', 5), point('ZAO', 6), point('SAO', 7)]
const sampleWithoutCao: Point[] = [point('SAO', 8), point('ZAO', 9)]

/** Stub generator: returns the given samples one per call, in order. */
function stubGenerate(...samples: Point[][]) {
  let i = 0
  return vi.fn<GenerateSample>(() => {
    const sample = samples[i]
    if (!sample) throw new Error(`stub generate: no sample #${i + 1}`)
    i += 1
    return sample
  })
}

const okrugIds = (points: readonly Point[]) => points.map((p) => p.okrugId)

describe('useMoscowSample', () => {
  it('generates the first sample immediately', () => {
    const generate = stubGenerate(sampleWithCao)
    const { points } = useMoscowSample({ okrugs, generate })
    expect(generate).toHaveBeenCalledTimes(1)
    expect(generate).toHaveBeenCalledWith(okrugs, SAMPLE_SIZE)
    expect(points.value).toEqual(sampleWithCao)
  })

  it('toggleOkrug hides and shows an okrug', () => {
    const { visiblePoints, hiddenOkrugIds, toggleOkrug } = useMoscowSample({
      okrugs,
      generate: stubGenerate(sampleWithCao),
    })
    toggleOkrug('CAO')
    expect(okrugIds(visiblePoints.value)).not.toContain('CAO')
    expect(visiblePoints.value).toHaveLength(2)
    expect(hiddenOkrugIds.value.has('CAO')).toBe(true)

    toggleOkrug('CAO')
    expect(hiddenOkrugIds.value.has('CAO')).toBe(false)
    expect(visiblePoints.value).toEqual(sampleWithCao)
  })

  it('replaces hiddenOkrugIds with a new Set on each change', () => {
    const { hiddenOkrugIds, toggleOkrug, showAll } = useMoscowSample({
      okrugs,
      generate: stubGenerate(sampleWithCao),
    })
    const initial = hiddenOkrugIds.value
    toggleOkrug('CAO')
    const afterHide = hiddenOkrugIds.value
    expect(afterHide).not.toBe(initial)
    expect(initial.size).toBe(0)
    showAll()
    expect(hiddenOkrugIds.value).not.toBe(afterHide)
    expect(afterHide.has('CAO')).toBe(true)
  })

  it('distribution ignores hidden okrugs', () => {
    const { distribution, toggleOkrug } = useMoscowSample({
      okrugs,
      generate: stubGenerate(sampleWithCao),
    })
    const before = distribution.value
    expect(before).toEqual([
      { okrugId: 'CAO', count: 2 },
      { okrugId: 'SAO', count: 1 },
      { okrugId: 'ZAO', count: 1 },
    ])
    toggleOkrug('CAO')
    expect(distribution.value).toEqual(before)
  })

  it('keeps hidden okrugs hidden after regenerate', () => {
    const generate = stubGenerate(sampleWithCao, sampleWithCao2)
    const { points, visiblePoints, hiddenOkrugIds, toggleOkrug, regenerate } = useMoscowSample({
      okrugs,
      generate,
    })
    toggleOkrug('CAO')
    regenerate()
    expect(generate).toHaveBeenCalledTimes(2)
    expect(points.value).toEqual(sampleWithCao2)
    expect(hiddenOkrugIds.value.has('CAO')).toBe(true)
    expect(okrugIds(visiblePoints.value)).not.toContain('CAO')
    expect(visiblePoints.value).toHaveLength(2)
  })

  it('hidden state survives a sample where the okrug is empty', () => {
    const { points, visiblePoints, hiddenOkrugIds, distribution, toggleOkrug, regenerate } =
      useMoscowSample({
        okrugs,
        generate: stubGenerate(sampleWithCao, sampleWithoutCao, sampleWithCao2),
      })
    toggleOkrug('CAO')

    regenerate()
    expect(points.value).toEqual(sampleWithoutCao)
    expect(distribution.value.find((e) => e.okrugId === 'CAO')?.count).toBe(0)
    expect(hiddenOkrugIds.value.has('CAO')).toBe(true)

    regenerate()
    expect(points.value).toEqual(sampleWithCao2)
    expect(hiddenOkrugIds.value.has('CAO')).toBe(true)
    expect(okrugIds(visiblePoints.value)).not.toContain('CAO')
  })

  it('showAll clears hidden okrugs', () => {
    const { points, visiblePoints, hiddenOkrugIds, toggleOkrug, showAll } = useMoscowSample({
      okrugs,
      generate: stubGenerate(sampleWithCao),
    })
    toggleOkrug('CAO')
    toggleOkrug('ZAO')
    showAll()
    expect(hiddenOkrugIds.value.size).toBe(0)
    expect(visiblePoints.value).toEqual(points.value)
  })

  it('passes a custom count to generate', () => {
    const generate = stubGenerate(sampleWithCao, sampleWithCao2)
    const { regenerate } = useMoscowSample({ okrugs, generate, count: 7 })
    regenerate()
    expect(generate).toHaveBeenNthCalledWith(1, okrugs, 7)
    expect(generate).toHaveBeenNthCalledWith(2, okrugs, 7)
  })
})
