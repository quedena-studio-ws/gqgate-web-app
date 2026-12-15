<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatDay, formatDayLong, niceMax } from '../composables/consoleFormat'
const props = defineProps<{ title: string; points: { date: string; value: number }[]; format: (value: number) => string }>()
const active = ref<number | null>(null)
const max = computed(() => niceMax(Math.max(0, ...props.points.map(point => point.value))))
const ticks = computed(() => [max.value, max.value / 2, 0])
const current = computed(() => active.value === null ? null : props.points[active.value] ?? null)
/** Keeps the tooltip inside the chart near both edges. */
const tooltipStyle = computed(() => {
  if (active.value === null) return {}
  const center = ((active.value + 0.5) / props.points.length) * 100
  const shift = center < 15 ? '0%' : center > 85 ? '-100%' : '-50%'
  return { left: `${center}%`, transform: `translateX(${shift})` }
})
/** Arrow keys, Home and End move between days so keyboard users read the same values. */
function move(keyboard: KeyboardEvent, index: number) {
  const { key: pressed, currentTarget } = keyboard
  const targets: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: props.points.length - 1 }
  const next = targets[pressed]
  if (next === undefined || next < 0 || next >= props.points.length) return
  keyboard.preventDefault()
  ;((currentTarget as HTMLElement).parentElement?.children[next] as HTMLElement | undefined)?.focus()
}
</script>
<template>
  <div class="flex gap-3">
    <div class="flex h-32 w-10 shrink-0 flex-col justify-between text-right text-label-m text-text-secondary" aria-hidden="true" data-testid="series-axis">
      <span v-for="tick in ticks" :key="tick" class="-my-2 leading-4">{{ format(tick) }}</span>
    </div>
    <div class="relative min-w-0 flex-1">
      <div class="pointer-events-none absolute inset-x-0 top-0 h-32" aria-hidden="true">
        <div class="absolute inset-x-0 top-0 border-t border-dashed border-border-subtle" />
        <div class="absolute inset-x-0 top-1/2 border-t border-dashed border-border-subtle" />
        <div class="absolute inset-x-0 bottom-0 border-t border-border-subtle" />
      </div>
      <div role="list" :aria-label="`${title}: ${points.length} días`" class="relative flex h-32 items-end gap-px" @mouseleave="active = null">
        <div v-for="(point, index) in points" :key="point.date" role="listitem" tabindex="0" :aria-label="`${formatDayLong(point.date)}: ${format(point.value)}`" class="flex h-full min-w-[2px] flex-1 cursor-default items-end outline-none" @mouseenter="active = index" @focus="active = index" @blur="active = null" @keydown="move($event, index)">
          <div class="w-full rounded-t-sm transition-colors" :class="active === index ? 'bg-primary-bright ring-2 ring-primary-base/40' : 'bg-primary-base'" :style="{ height: point.value > 0 ? `${Math.max(2, (point.value / max) * 100)}%` : '2px' }" />
        </div>
      </div>
      <div v-if="current" role="tooltip" data-testid="series-tooltip" class="pointer-events-none absolute -top-2 z-10 -translate-y-full rounded-md bg-text-primary px-3 py-2 text-center whitespace-nowrap text-text-on-primary shadow-elevation-floating" :style="tooltipStyle">
        <p class="text-label-m opacity-80">{{ formatDayLong(current.date) }}</p>
        <p class="text-body-m-bold">{{ format(current.value) }}</p>
      </div>
      <div class="mt-2 flex justify-between text-label-m text-text-secondary"><span>{{ formatDay(points[0]!.date) }}</span><span>{{ formatDay(points[points.length - 1]!.date) }}</span></div>
    </div>
  </div>
</template>
