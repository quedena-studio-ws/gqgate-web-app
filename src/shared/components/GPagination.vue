<script setup lang="ts">
import GButton from './GButton.vue'
withDefaults(defineProps<{ page: number; totalPages: number; loading?: boolean }>(), { loading: false })
const emit = defineEmits<{ 'update:page': [page: number] }>()
</script>
<template><nav aria-label="Paginación" class="flex items-center justify-end gap-4 text-body-m text-text-secondary"><span>Página {{ totalPages === 0 ? 0 : page + 1 }} de {{ totalPages }}</span><GButton variant="secondary" size="sm" icon="chevron_left" aria-label="Página anterior" :disabled="loading || page <= 0 || totalPages === 0" @click="emit('update:page', page - 1)" /><GButton variant="secondary" size="sm" icon="chevron_right" aria-label="Página siguiente" :disabled="loading || page >= totalPages - 1" @click="emit('update:page', page + 1)" /></nav></template>
