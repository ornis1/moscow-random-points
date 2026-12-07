import type { DistributionEntry, Okrug, OkrugId, Point } from './types'

/**
 * Распределение выборки по АО: по одной записи на каждый округ каталога,
 * в порядке `okrugs`, включая округа с `count: 0`.
 */
export function computeDistribution(
  points: readonly Point[],
  okrugs: readonly Okrug[],
): DistributionEntry[] {
  const counts = new Map<OkrugId, number>()
  for (const p of points) counts.set(p.okrugId, (counts.get(p.okrugId) ?? 0) + 1)
  return okrugs.map((o) => ({ okrugId: o.id, count: counts.get(o.id) ?? 0 }))
}
