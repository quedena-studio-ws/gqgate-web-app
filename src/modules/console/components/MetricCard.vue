<script setup lang="ts">
import { computed } from 'vue'
import GButton from '@/shared/components/GButton.vue'
import type { MetricState } from '../composables/useConsole'
import { formatCell, formatDay, formatNumber } from '../composables/consoleFormat'
const props = defineProps<{ state: MetricState }>()
const emit = defineEmits<{ retry: [] }>()
const metric = computed(() => props.state.metric)
const format = (value: number | null | undefined) => formatNumber(value, metric.value.unit, metric.value.currency)
const points = computed(() => props.state.data?.points ?? [])
const items = computed(() => props.state.data?.items ?? [])
const maxPoint = computed(() => Math.max(0, ...points.value.map(point => point.value)))
const maxItem = computed(() => Math.max(0, ...items.value.map(item => item.value)))
const total = computed(() => points.value.reduce((sum, point) => sum + point.value, 0))
const wide = computed(() => metric.value.widget !== 'KPI')
</script>
<template>
  <article :aria-label="metric.title" class="flex min-h-[160px] flex-col rounded-lg border border-border-subtle bg-surface-card p-6" :class="wide ? 'md:col-span-2' : ''">
    <header class="mb-4"><h3 class="text-title-m">{{ metric.title }}</h3><p v-if="metric.subtitle" class="mt-1 text-body-m text-text-secondary">{{ metric.subtitle }}</p></header>
    <p v-if="state.loading" role="status" class="text-body-m text-text-secondary">Consultando…</p>
    <div v-else-if="state.error" role="alert" class="flex flex-1 flex-col items-start gap-3"><p class="text-body-m text-danger-base">No pudimos obtener esta métrica. No mostramos valores anteriores.</p><GButton variant="secondary" size="sm" icon="refresh" @click="emit('retry')">Reintentar</GButton></div>
    <template v-else-if="state.data">
      <p v-if="metric.widget === 'KPI'" class="text-display" data-testid="kpi-value">{{ format(state.data.value) }}</p>
      <div v-else-if="metric.widget === 'TIME_SERIES'">
        <p v-if="!points.length" class="text-body-m text-text-secondary">Sin datos en el periodo.</p>
        <template v-else>
          <p class="mb-3 text-body-m text-text-secondary">Total del periodo: <span class="text-body-m-bold text-text-primary">{{ format(total) }}</span></p>
          <div role="img" :aria-label="`${metric.title}: ${points.length} días`" class="flex h-32 items-end gap-px">
            <div v-for="point in points" :key="point.date" :title="`${formatDay(point.date)}: ${format(point.value)}`" class="min-w-[2px] flex-1 rounded-t-sm bg-primary-base" :style="{ height: maxPoint ? `${Math.max(2, (point.value / maxPoint) * 100)}%` : '2px' }" />
          </div>
          <div class="mt-2 flex justify-between text-label-m text-text-secondary"><span>{{ formatDay(points[0]!.date) }}</span><span>{{ formatDay(points[points.length - 1]!.date) }}</span></div>
        </template>
      </div>
      <ul v-else-if="metric.widget === 'BREAKDOWN'" class="grid gap-3">
        <li v-if="!items.length" class="text-body-m text-text-secondary">Sin datos.</li>
        <li v-for="item in items" :key="item.label"><div class="mb-1 flex justify-between gap-4 text-body-m"><span>{{ item.label }}</span><span class="text-body-m-bold">{{ format(item.value) }}</span></div><div class="h-2 rounded-full bg-surface-container"><div class="h-2 rounded-full bg-primary-base" :style="{ width: maxItem ? `${(item.value / maxItem) * 100}%` : '0%' }" /></div></li>
      </ul>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-body-m"><thead><tr><th v-for="column in state.data.columns ?? []" :key="column.id" class="border-b border-border-subtle px-2 py-2 text-label-m text-text-secondary">{{ column.label }}</th></tr></thead>
          <tbody><tr v-for="(row, index) in state.data.rows ?? []" :key="index"><td v-for="column in state.data.columns ?? []" :key="column.id" class="border-b border-border-subtle px-2 py-2">{{ formatCell(row[column.id] ?? null, column.type) }}</td></tr></tbody></table>
        <p v-if="!(state.data.rows ?? []).length" class="py-4 text-body-m text-text-secondary">Sin filas.</p>
      </div>
    </template>
  </article>
</template>
