<script setup lang="ts">
import GModal from '@/shared/components/GModal.vue'
import GInput from '@/shared/components/GInput.vue'
import { useCountrySelector } from '../composables/useCountrySelector'
defineProps<{ selected: string }>()
const emit = defineEmits<{ select: [code: string]; close: [] }>()
const { query, filteredCountries } = useCountrySelector()
</script>
<template><GModal :open="true" title="País" secondary-label="Cerrar" @close="emit('close')" @secondary="emit('close')"><p class="mb-2 text-label-m text-text-secondary">SELECCIONAR</p><GInput v-model="query" label="Buscar país" placeholder="Nombre o código ISO" /><div class="mt-4 max-h-[280px] overflow-y-auto"><button v-for="country in filteredCountries" :key="country.value" type="button" :aria-pressed="selected === country.value" class="block min-h-[50px] w-full rounded-sm px-3 py-3 text-left text-label-l text-text-primary outline-none hover:bg-surface-container focus-visible:shadow-glow-primary" @click="emit('select', country.value)">{{ country.label }}</button><p v-if="!filteredCountries.length" role="status" class="px-3 py-4 text-body-m">No se encontraron países.</p></div></GModal></template>
