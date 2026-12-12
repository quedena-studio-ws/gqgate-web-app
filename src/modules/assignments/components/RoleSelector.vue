<script setup lang="ts">
import GButton from '@/shared/components/GButton.vue'
import { useModal } from '@/shared/composables/useModal'
import { useId } from 'vue'
const props = defineProps<{ open: boolean; title: string; options: readonly { value: string; label: string }[] }>()
const emit = defineEmits<{ close: []; select: [value: string] }>()
const id = useId()
const { panel } = useModal(() => props.open, () => emit('close'))
</script>
<template><Teleport to="body"><div v-if="open" data-testid="modal-scrim" class="fixed inset-0 z-50 flex items-center justify-center bg-text-primary/30 p-6" @click.self="emit('close')"><section ref="panel" role="dialog" aria-modal="true" :aria-labelledby="id" tabindex="-1" class="max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-lg bg-surface-card p-6 shadow-elevation-floating outline-none"><p class="text-label-m text-text-secondary">SELECCIONAR</p><h2 :id="id" class="mt-1 mb-3 text-body-l">{{ title }}</h2><div class="grid"><button v-for="option in options" :key="option.value" type="button" class="rounded-sm px-3 py-4 text-left text-label-l text-text-primary hover:bg-surface-container focus-visible:shadow-glow-primary focus-visible:outline-none" @click="emit('select', option.value)">{{ option.label }}</button></div><div class="mt-4 flex justify-center"><GButton variant="ghost" @click="emit('close')">Cerrar</GButton></div></section></div></Teleport></template>
