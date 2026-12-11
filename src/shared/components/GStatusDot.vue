<script setup lang="ts">
withDefaults(defineProps<{ tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral'; label: string }>(), { tone: 'neutral' })
const tones = { success: 'bg-secondary-base', warning: 'bg-tertiary-base', danger: 'bg-danger-base', info: 'bg-info-base', neutral: 'bg-text-secondary' }
</script>
<template><span class="inline-flex items-center gap-2 text-label-l text-text-secondary"><span aria-hidden="true" class="size-2 shrink-0 rounded-full" :class="tones[tone]" />{{ label }}</span></template>
