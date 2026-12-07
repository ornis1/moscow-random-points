import type { EChartsOption } from 'echarts'
import type { DistributionEntry, Okrug, OkrugId } from '../../domain/types'
import { HIDDEN_OPACITY } from '../../domain/constants'

/** Элемент данных сектора. `okrugId` нужен обработчику клика. */
export interface PieSectorDatum {
  name: string
  value: number
  okrugId: OkrugId
  itemStyle: { color: string; opacity: number }
}

/** «1 точка», «2 точки», «5 точек», «11 точек», «21 точка». */
export function pluralizePoints(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  let word: string
  if (mod10 === 1 && mod100 !== 11) word = 'точка'
  else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) word = 'точки'
  else word = 'точек'
  return `${n} ${word}`
}

/**
 * Опция ECharts для круговой диаграммы распределения по АО.
 * Секторы только для АО с точками (Q12), в порядке `distribution`.
 * Скрытый АО сохраняет размер и цвет сектора, но становится полупрозрачным (Q5):
 * даже когда скрыты все АО, видно, какой сектор чей.
 */
export function buildPieOption(
  okrugs: readonly Okrug[],
  distribution: readonly DistributionEntry[],
  hiddenOkrugIds: ReadonlySet<OkrugId>,
): EChartsOption {
  const byId = new Map(okrugs.map((o) => [o.id, o]))

  const data: PieSectorDatum[] = []
  for (const { okrugId, count } of distribution) {
    const okrug = byId.get(okrugId)
    if (!okrug || count <= 0) continue
    data.push({
      name: okrug.abbr,
      value: count,
      okrugId,
      // opacity задаётся всегда, чтобы снова показанный сектор не унаследовал прозрачность
      itemStyle: { color: okrug.color, opacity: hiddenOkrugIds.has(okrugId) ? HIDDEN_OPACITY : 1 },
    })
  }

  return {
    animation: true,
    animationDurationUpdate: 400,
    tooltip: {
      trigger: 'item',
      confine: true,
      formatter: (params) => {
        const p = Array.isArray(params) ? params[0] : params
        const datum = p?.data as PieSectorDatum | undefined
        if (!datum) return ''
        const name = byId.get(datum.okrugId)?.name ?? datum.name
        return `${name}<br/>${pluralizePoints(datum.value)} (${p!.percent ?? 0}%)`
      },
    },
    series: [
      {
        type: 'pie',
        selectedMode: false,
        cursor: 'pointer',
        // opacity: 1 — подписи скрытых секторов не наследуют их прозрачность и остаются читаемыми.
        label: { formatter: '{b}: {c}', opacity: 1 },
        // Короткие выноски: при длине по умолчанию на ширине 375px подписи обрезаются («ТА…»).
        labelLine: { length: 10, length2: 8, lineStyle: { opacity: 1 } },
        data,
      },
    ],
  }
}
