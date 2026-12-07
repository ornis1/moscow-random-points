import { computed, shallowReadonly, shallowRef } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { SAMPLE_SIZE } from '../domain/constants'
import { computeDistribution } from '../domain/distribution'
import type { DistributionEntry, GenerateSample, Okrug, OkrugId, Point } from '../domain/types'

export interface UseMoscowSampleOptions {
  okrugs: readonly Okrug[]
  generate: GenerateSample
  /** Размер выборки; по умолчанию `SAMPLE_SIZE`. */
  count?: number
}

export interface MoscowSample {
  /** Текущая выборка целиком. */
  points: Readonly<Ref<Point[]>>
  /** Точки выборки без точек скрытых округов. */
  visiblePoints: ComputedRef<Point[]>
  /** Распределение всей выборки; от скрытых округов не зависит. */
  distribution: ComputedRef<DistributionEntry[]>
  /** Скрытые округа; при каждом изменении — новый `Set`. */
  hiddenOkrugIds: Readonly<Ref<ReadonlySet<OkrugId>>>
  regenerate(): void
  toggleOkrug(id: OkrugId): void
  showAll(): void
}

/**
 * Состояние страницы: выборка и скрытые округа. Первая выборка генерируется сразу.
 * Скрытые округа переживают перегенерацию, в том числе выборки, где у округа 0 точек.
 */
export function useMoscowSample(options: UseMoscowSampleOptions): MoscowSample {
  const { okrugs, generate, count = SAMPLE_SIZE } = options

  const points = shallowRef<Point[]>(generate(okrugs, count))
  const hiddenOkrugIds = shallowRef<ReadonlySet<OkrugId>>(new Set())

  const visiblePoints = computed(() =>
    points.value.filter((p) => !hiddenOkrugIds.value.has(p.okrugId)),
  )
  const distribution = computed(() => computeDistribution(points.value, okrugs))

  function regenerate(): void {
    points.value = generate(okrugs, count)
  }

  function toggleOkrug(id: OkrugId): void {
    const next = new Set(hiddenOkrugIds.value)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    hiddenOkrugIds.value = next
  }

  function showAll(): void {
    if (hiddenOkrugIds.value.size === 0) return
    hiddenOkrugIds.value = new Set()
  }

  return {
    points: shallowReadonly(points),
    visiblePoints,
    distribution,
    hiddenOkrugIds: shallowReadonly(hiddenOkrugIds),
    regenerate,
    toggleOkrug,
    showAll,
  }
}
