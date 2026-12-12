<script setup lang="ts">
import { useId } from 'vue'
import GButton from './GButton.vue'
import GIcon from './GIcon.vue'
import { useModal } from '../composables/useModal'
const props = defineProps<{ open: boolean; title: string; primaryLabel?: string; secondaryLabel?: string; danger?: boolean; loading?: boolean }>()
const emit = defineEmits<{ close: []; primary: []; secondary: [] }>()
const titleId = useId()
const { panel } = useModal(() => props.open, () => emit('close'))
</script>
<template><Teleport to="body"><div v-if="open" data-testid="modal-scrim" class="fixed inset-0 z-50 flex items-center justify-center bg-text-primary/30 p-6" @click.self="emit('close')"><section ref="panel" role="dialog" aria-modal="true" :aria-labelledby="titleId" tabindex="-1" class="max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-lg bg-surface-card p-8 shadow-elevation-floating outline-none"><header class="mb-6 flex items-center justify-between gap-4"><h2 :id="titleId" class="text-headline-l">{{ title }}</h2><button type="button" aria-label="Cerrar" class="rounded-sm p-1 text-text-secondary focus-visible:shadow-glow-primary focus-visible:outline-none" @click="emit('close')"><GIcon name="close" /></button></header><div class="text-body-l text-text-secondary"><slot /></div><footer v-if="primaryLabel || secondaryLabel || $slots.actions" class="mt-6 flex justify-end gap-3"><slot name="actions"><GButton v-if="secondaryLabel" variant="ghost" @click="emit('secondary')">{{ secondaryLabel }}</GButton><GButton v-if="primaryLabel" :variant="danger ? 'danger' : 'primary'" :loading="loading" @click="emit('primary')">{{ primaryLabel }}</GButton></slot></footer></section></div></Teleport></template>
