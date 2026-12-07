<script setup lang="ts">
import MapView from './components/map/MapView.vue'
import DistributionPie from './components/pie/DistributionPie.vue'
import { useMoscowSample } from './composables/useMoscowSample'
import { SAMPLE_SIZE } from './domain/constants'
import { generateSample } from './domain/generateSample'
import { OKRUGS } from './domain/okrugs'

const { visiblePoints, distribution, hiddenOkrugIds, regenerate, toggleOkrug, showAll } =
  useMoscowSample({ okrugs: OKRUGS, generate: generateSample })
</script>

<template>
  <div class="layout">
    <main class="map-area">
      <MapView :okrugs="OKRUGS" :points="visiblePoints" :hidden-okrug-ids="hiddenOkrugIds" />
    </main>

    <aside class="panel">
      <header>
        <h1 class="title">Случайные точки Москвы</h1>
        <p class="caption">
          {{ SAMPLE_SIZE }} случайных точек в границах Москвы. Клик по сектору скрывает или
          показывает точки округа.
        </p>
      </header>

      <div class="pie-area">
        <DistributionPie
          :okrugs="OKRUGS"
          :distribution="distribution"
          :hidden-okrug-ids="hiddenOkrugIds"
          @toggle="toggleOkrug"
        />
      </div>

      <div class="actions">
        <button type="button" class="button button--primary" @click="regenerate">
          Перегенерировать
        </button>
        <button
          type="button"
          class="button button--secondary"
          :disabled="hiddenOkrugIds.size === 0"
          @click="showAll"
        >
          Показать все
        </button>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: 2fr 1fr;
  height: 100dvh;
}

.map-area {
  min-width: 0;
  height: 100%;
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  padding: 24px;
  border-left: 1px solid var(--border);
  overflow-y: auto;
}

.title {
  margin: 0 0 8px;
  font-size: 1.5rem;
  line-height: 1.2;
  font-weight: 600;
}

.caption {
  margin: 0;
  color: var(--muted);
}

.pie-area {
  flex: 1 1 auto;
  min-height: 300px;
  display: flex;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.button {
  flex: 1 1 auto;
  padding: 10px 16px;
  border: 1px solid var(--accent);
  border-radius: 6px;
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}

.button--primary {
  background: var(--accent);
  color: #fff;
}

.button--primary:hover {
  background: var(--accent-hover);
  border-color: var(--accent-hover);
}

.button--secondary {
  background: transparent;
  color: var(--accent);
}

.button--secondary:hover:not(:disabled) {
  background: var(--accent-soft);
}

.button:disabled {
  border-color: var(--border);
  color: var(--muted);
  cursor: not-allowed;
}

.button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

@media (max-width: 767.98px) {
  .layout {
    grid-template-columns: 1fr;
    height: auto;
  }

  .map-area {
    height: 60dvh;
  }

  .panel {
    padding: 16px;
    border-left: none;
    border-top: 1px solid var(--border);
    overflow-y: visible;
  }

  .pie-area {
    flex: none;
    height: 320px;
  }
}
</style>
