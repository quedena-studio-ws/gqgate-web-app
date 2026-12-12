<script setup lang="ts">
defineProps<{ title: string; subtitle?: string; code?: string }>()
</script>
<template><div class="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle px-4 py-4 last:border-0"><div class="min-w-0"><p class="text-body-l">{{ title }}</p><p v-if="subtitle" class="mt-1 text-body-m text-text-secondary">{{ subtitle }}</p><p v-if="code" class="mt-1 text-mono-m text-text-secondary">{{ code }}</p><slot /></div><div class="flex items-center gap-3"><slot name="meta" /><slot name="actions" /></div></div></template>
