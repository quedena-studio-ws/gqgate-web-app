<script setup lang="ts">
import { useId } from 'vue'
defineProps<{ tabs: readonly { value: string; label: string; disabled?: boolean }[]; label?: string }>()
const model = defineModel<string>({ required: true })
const id = useId()
function move(event: KeyboardEvent) {
 if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
 const buttons = Array.from((event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('button:not([disabled])'))
 const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
 const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (current + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length
 event.preventDefault()
 buttons[next]?.focus()
 buttons[next]?.click()
}
</script>
<template><div role="tablist" :aria-label="label ?? 'Secciones'" class="flex gap-4 border-b border-border-subtle" @keydown="move"><button v-for="tab in tabs" :id="id + '-' + tab.value" :key="tab.value" role="tab" type="button" :aria-selected="model === tab.value" :tabindex="model === tab.value ? 0 : -1" :disabled="tab.disabled" class="border-b-2 px-3 py-3 text-label-l outline-none focus-visible:shadow-glow-primary disabled:opacity-50" :class="model === tab.value ? 'border-text-primary text-text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'" @click="model = tab.value">{{ tab.label }}</button></div></template>
