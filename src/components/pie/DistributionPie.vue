<script setup lang="ts">
import { computed } from 'vue';
import { use, type ECElementEvent } from 'echarts/core';
import { PieChart } from 'echarts/charts';
import { TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import VChart from 'vue-echarts';
import type { DistributionEntry, Okrug, OkrugId } from '../../domain/types';
import { buildPieOption, type PieSectorDatum } from './pieOption';

use([PieChart, TooltipComponent, CanvasRenderer]);

const props = defineProps<{
  okrugs: readonly Okrug[];
  distribution: readonly DistributionEntry[];
  hiddenOkrugIds: ReadonlySet<OkrugId>;
}>();

const emit = defineEmits<{
  toggle: [okrugId: OkrugId];
}>();

const option = computed(() =>
  buildPieOption(props.okrugs, props.distribution, props.hiddenOkrugIds),
);

function onClick(params: ECElementEvent) {
  if (params.componentType !== 'series') return;
  const datum = params.data as PieSectorDatum | null | undefined;
  if (datum && typeof datum === 'object' && 'okrugId' in datum) {
    emit('toggle', datum.okrugId);
  }
}
</script>

<template>
  <VChart class="distribution-pie" :option="option" autoresize @click="onClick" />
</template>

<style scoped>
.distribution-pie {
  width: 100%;
  height: 100%;
  min-height: 300px;
}
</style>
