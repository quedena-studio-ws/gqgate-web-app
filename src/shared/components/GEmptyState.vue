<script setup lang="ts">
import GIcon from './GIcon.vue'
withDefaults(defineProps<{ title: string; description?: string; icon?: string }>(), { icon: 'search_off', description: undefined })
</script>
<template><section class="flex flex-col items-center gap-4 rounded-lg border border-border-subtle bg-surface-card px-6 py-16 text-center"><GIcon :name="icon" :size="24" class="text-text-muted" /><h2 class="text-headline">{{ title }}</h2><p v-if="description" class="w-full max-w-[448px] text-body-m text-text-secondary">{{ description }}</p><slot /><div v-if="$slots.actions" class="mt-2"><slot name="actions" /></div></section></template>
