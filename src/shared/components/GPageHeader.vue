<script setup lang="ts">
defineProps<{ eyebrow?: string; title: string; subtitle?: string }>()
</script>
<template><header class="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p v-if="eyebrow" class="mb-2 text-label-s text-text-muted">{{ eyebrow }}</p><h1 class="text-display">{{ title }}</h1><p v-if="subtitle" class="mt-2 text-body-l text-text-secondary">{{ subtitle }}</p></div><div v-if="$slots.actions" class="flex items-center gap-3"><slot name="actions" /></div></header></template>
