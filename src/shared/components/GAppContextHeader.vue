<script setup lang="ts">
import GBackLink from './GBackLink.vue'
import GStatusDot from './GStatusDot.vue'
import GTabs from './GTabs.vue'
defineProps<{ name: string; code: string; status: string; tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral'; lastCheck?: string }>()
const tab = defineModel<string>('tab', { default: 'connection' })
const tabs = [{value:'connection',label:'Conexión'},{value:'users',label:'Usuarios'},{value:'roles',label:'Roles'},{value:'console',label:'Consola'}]
</script>
<template><header class="mb-6"><GBackLink /><div class="mt-6 mb-6 flex flex-wrap items-center justify-between gap-4"><div><h1 class="text-display">{{ name }}</h1><div class="mt-2 flex flex-wrap items-center gap-4"><span class="text-mono-m text-text-secondary">{{ code }}</span><GStatusDot :tone="tone" :label="status" /><slot name="last-check"><span v-if="lastCheck" class="text-body-m text-text-secondary">Última comprobación {{ lastCheck }}</span></slot></div></div><div class="flex items-center gap-3"><slot name="actions" /></div></div><GTabs v-model="tab" :tabs="tabs" /></header></template>
