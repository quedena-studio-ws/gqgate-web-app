<script setup lang="ts">
import GIcon from './GIcon.vue'
withDefaults(defineProps<{ to?: string; label?: string }>(), { to: '/applications', label: 'Aplicaciones' })
</script>
<template><RouterLink :to="to" class="inline-flex items-center gap-2 rounded-sm text-label-l text-text-secondary hover:text-primary-base focus-visible:shadow-glow-primary focus-visible:outline-none"><GIcon name="arrow_back" :size="16" />{{ label }}</RouterLink></template>
