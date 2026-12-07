<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Okrug, OkrugId, Point } from '../../domain/types'
import { createPointLayer, okrugBoundaryStyle } from './mapLayers'

const props = defineProps<{
  okrugs: readonly Okrug[]
  /** Only the visible points: the parent filters out hidden okrugs. */
  points: readonly Point[]
  hiddenOkrugIds: ReadonlySet<OkrugId>
}>()

const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION =
  '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

const container = useTemplateRef<HTMLDivElement>('container')

const okrugsById = computed(
  () => Object.fromEntries(props.okrugs.map((o) => [o.id, o])) as Record<OkrugId, Okrug>,
)

// Leaflet objects are kept outside Vue reactivity on purpose.
let map: L.Map | null = null
let pointLayer: L.LayerGroup | null = null
const boundaries = new Map<OkrugId, L.Polygon>()

/** GeoJSON rings are [lng, lat]; Leaflet expects [lat, lng]. */
function toLatLngs(okrug: Okrug): L.LatLngTuple[][][] {
  return okrug.polygons.map((rings) =>
    rings.map((ring) => ring.map(([lng, lat]): L.LatLngTuple => [lat, lng])),
  )
}

function renderPoints(): void {
  if (!map) return
  pointLayer?.remove()
  pointLayer = createPointLayer(props.points, okrugsById.value).addTo(map)
}

function restyleBoundaries(): void {
  for (const [id, polygon] of boundaries) {
    polygon.setStyle(okrugBoundaryStyle(okrugsById.value[id], props.hiddenOkrugIds.has(id)))
  }
}

onMounted(() => {
  if (!container.value) return
  map = L.map(container.value)
  L.tileLayer(TILE_URL, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(map)

  const bounds = L.latLngBounds([])
  for (const okrug of props.okrugs) {
    const polygon = L.polygon(toLatLngs(okrug), {
      ...okrugBoundaryStyle(okrug, props.hiddenOkrugIds.has(okrug.id)),
      interactive: false,
    }).addTo(map)
    boundaries.set(okrug.id, polygon)
    bounds.extend(polygon.getBounds())
  }
  // Fit to Moscow only once, on first load; regenerating never moves the map (Q15).
  if (bounds.isValid()) map.fitBounds(bounds)
  else map.setView([55.75, 37.62], 9)

  renderPoints()
})

// deep: 1 also catches in-place mutation of the array / Set by the parent.
watch(() => props.points, renderPoints, { deep: 1 })
watch(() => props.hiddenOkrugIds, restyleBoundaries, { deep: 1 })

onBeforeUnmount(() => {
  map?.remove()
  map = null
  pointLayer = null
  boundaries.clear()
})
</script>

<template>
  <div ref="container" class="map-view" />
</template>

<style scoped>
.map-view {
  width: 100%;
  height: 100%;
}
</style>
