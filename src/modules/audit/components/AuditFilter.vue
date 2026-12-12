<script setup lang="ts">
import { computed, ref } from 'vue'
import GIcon from '@/shared/components/GIcon.vue'
import { useModal } from '@/shared/composables/useModal'
import type { AuditOption } from '../types/AuditEvent'
const props = defineProps<{ label: string; title?: string; value: string; options: AuditOption[] }>()
const emit = defineEmits<{ select: [value: string] }>()
const open = ref(false)
const { panel } = useModal(() => open.value, () => { open.value = false })
const selected = computed(() => props.options.find(option => option.value === props.value)?.label ?? props.value)
function select(value: string) { emit('select', value); open.value = false }
</script>
<template>
  <div class="grid gap-2">
    <span class="text-label-l">{{ label }}</span>
    <button type="button" :aria-label="label + ': ' + selected" :aria-expanded="open" aria-haspopup="dialog" class="flex h-12 items-center justify-between gap-3 rounded-md border border-border-outline bg-surface-card px-3 text-left text-body-l outline-none focus-visible:shadow-glow-primary" @click="open = true"><span class="truncate">{{ selected }}</span><GIcon name="expand_more" :size="16" class="text-text-secondary" /></button>
    <Teleport to="body">
      <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center bg-surface-container p-6" @click.self="open = false">
        <section ref="panel" role="dialog" aria-modal="true" :aria-label="title ?? label" tabindex="-1" :style="{ transform: `translateY(${-4 * options.length}px)` }" class="max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-lg bg-surface-card p-6 shadow-elevation-floating outline-none">
          <p class="text-label-m text-text-secondary">SELECCIONAR</p><h2 class="mt-1 text-body-l">{{ title ?? label }}</h2>
          <div class="mt-3" role="group" :aria-label="title ?? label"><button v-for="option in options" :key="option.value" type="button" :aria-pressed="value === option.value" class="block min-h-[50px] w-full rounded-sm px-3 text-left text-label-l outline-none hover:bg-surface-container focus-visible:shadow-glow-primary" @click="select(option.value)">{{ option.label }}</button></div>
          <slot :close="() => { open = false }" />
          <button type="button" class="mt-3 h-[34px] w-full rounded-md text-label-l text-text-secondary outline-none focus-visible:shadow-glow-primary" @click="open = false">Cerrar</button>
        </section>
      </div>
    </Teleport>
  </div>
</template>
