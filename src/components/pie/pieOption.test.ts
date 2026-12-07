import { describe, it, expect } from 'vitest'
import type { DistributionEntry, Okrug, OkrugId } from '../../domain/types'
import { HIDDEN_OPACITY } from '../../domain/constants'
import { buildPieOption, pluralizePoints, type PieSectorDatum } from './pieOption'

function okrug(id: OkrugId, abbr: string, name: string, color: string): Okrug {
  return { id, abbr, name, color, polygons: [], bbox: [0, 0, 0, 0] }
}

const OKRUGS: Okrug[] = [
  okrug('CAO', 'ЦАО', 'Центральный административный округ', '#111111'),
  okrug('SAO', 'САО', 'Северный административный округ', '#222222'),
  okrug('SVAO', 'СВАО', 'Северо-Восточный административный округ', '#333333'),
  okrug('ZELAO', 'ЗелАО', 'Зеленоградский административный округ', '#444444'),
]

const DISTRIBUTION: DistributionEntry[] = [
  { okrugId: 'CAO', count: 7 },
  { okrugId: 'SAO', count: 50 },
  { okrugId: 'SVAO', count: 43 },
  { okrugId: 'ZELAO', count: 0 },
]

interface PieSeries {
  type: string
  selectedMode: unknown
  label: { formatter: unknown; opacity?: number }
  labelLine: { lineStyle?: { opacity?: number } }
  data: PieSectorDatum[]
}

function onlySeries(option: ReturnType<typeof buildPieOption>): PieSeries {
  const series = option.series
  expect(Array.isArray(series)).toBe(true)
  const list = series as unknown as PieSeries[]
  expect(list).toHaveLength(1)
  return list[0]!
}

describe('pluralizePoints', () => {
  it.each([
    [1, '1 точка'],
    [2, '2 точки'],
    [5, '5 точек'],
    [11, '11 точек'],
    [21, '21 точка'],
    [22, '22 точки'],
  ])('%i → %s', (n, expected) => {
    expect(pluralizePoints(n)).toBe(expected)
  })
})

describe('buildPieOption', () => {
  it('builds a single pie series without selection and with value labels', () => {
    const series = onlySeries(buildPieOption(OKRUGS, DISTRIBUTION, new Set()))
    expect(series.type).toBe('pie')
    expect(series.selectedMode).toBe(false)
    expect(series.label.formatter).toBe('{b}: {c}')
  })

  it('labels stay readable for translucent hidden sectors', () => {
    const series = onlySeries(buildPieOption(OKRUGS, DISTRIBUTION, new Set<OkrugId>(['SAO'])))
    expect(series.label.opacity).toBe(1)
    expect(series.labelLine.lineStyle?.opacity).toBe(1)
  })

  it('one sector per non-empty okrug, catalog order', () => {
    const { data } = onlySeries(buildPieOption(OKRUGS, DISTRIBUTION, new Set()))
    expect(data.map((d) => [d.name, d.value])).toEqual([
      ['ЦАО', 7],
      ['САО', 50],
      ['СВАО', 43],
    ])
    expect(data.map((d) => d.itemStyle.color)).toEqual(['#111111', '#222222', '#333333'])
  })

  it('omits zero-count okrugs', () => {
    const { data } = onlySeries(buildPieOption(OKRUGS, DISTRIBUTION, new Set<OkrugId>(['ZELAO'])))
    expect(data.find((d) => d.okrugId === 'ZELAO')).toBeUndefined()
    expect(data.find((d) => d.name === 'ЗелАО')).toBeUndefined()
  })

  it('hidden okrug keeps its value and colour but turns translucent', () => {
    const { data } = onlySeries(buildPieOption(OKRUGS, DISTRIBUTION, new Set<OkrugId>(['SAO'])))
    const sao = data.find((d) => d.okrugId === 'SAO')!
    expect(sao.value).toBe(50)
    expect(sao.itemStyle).toEqual({ color: '#222222', opacity: HIDDEN_OPACITY })
    const cao = data.find((d) => d.okrugId === 'CAO')!
    // opacity is explicit so a re-shown sector never inherits the translucent value
    expect(cao.itemStyle).toEqual({ color: '#111111', opacity: 1 })
  })

  it('sector carries okrugId for click handling', () => {
    const { data } = onlySeries(buildPieOption(OKRUGS, DISTRIBUTION, new Set()))
    expect(data.map((d) => d.okrugId)).toEqual(['CAO', 'SAO', 'SVAO'])
  })

  it('tooltip shows full name, pluralized count and percent', () => {
    const option = buildPieOption(OKRUGS, DISTRIBUTION, new Set())
    const tooltip = option.tooltip as { formatter: (p: unknown) => string }
    const { data } = onlySeries(option)
    const text = tooltip.formatter({ data: data[0], percent: 7 })
    expect(text).toContain('Центральный административный округ')
    expect(text).toContain('7 точек')
    expect(text).toContain('7%')
  })
})
