<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import GAppContextHeader from '@/shared/components/GAppContextHeader.vue'
import GButton from '@/shared/components/GButton.vue'
import GNotice from '@/shared/components/GNotice.vue'
import MetricCard from '../components/MetricCard.vue'
import ResourcePanel from '../components/ResourcePanel.vue'
import { useConsole } from '../composables/useConsole'
import { formatDay } from '../composables/consoleFormat'
const route = useRoute(); const router = useRouter()
const applicationId = computed(() => String(route.params.applicationId))
const tab = computed<string>({ get: () => 'console', set: value => { if (value !== 'console') void router.push({ name: value === 'connection' ? 'application-connection' : value === 'roles' ? 'application-roles' : 'application-users', params: { applicationId: applicationId.value } }) } })
const vm = useConsole(() => applicationId.value)
const { application, disabled, catalog, loading, error, draft, period, periodError, sections, hasPeriodMetrics } = vm
const status = computed(() => application.value?.status === 'DISABLED' ? 'Deshabilitada' : application.value?.verified ? 'Conectada' : 'Sin comprobar')
onMounted(() => { void vm.initialize() })
</script>
<template><div class="pt-10">
  <GAppContextHeader v-if="application" v-model:tab="tab" :name="application.name" :code="application.code" :status="status" :tone="status === 'Conectada' ? 'success' : 'warning'" />
  <GNotice v-if="disabled" tone="warning" title="Administración deshabilitada">Habilita la administración de {{ application?.name }} desde Conexión para consultar su consola.</GNotice>
  <p v-else-if="loading" role="status" class="py-12 text-center text-text-secondary">Consultando la consola de la aplicación…</p>
  <section v-else-if="error" class="mx-auto flex min-h-[360px] max-w-[448px] flex-col items-center justify-center gap-4 text-center"><p class="text-label-s text-text-secondary">No se pudo consultar</p><h2 class="text-headline-l">No pudimos abrir la consola</h2><p class="text-body-l text-text-secondary">{{ error.status === 502 ? 'La aplicación respondió fuera del contrato de consola.' : 'La aplicación no respondió a tiempo.' }} No mostramos datos anteriores.</p><GButton variant="secondary" icon="refresh" class="mt-6" @click="vm.load">Reintentar</GButton></section>
  <section v-else-if="catalog && !catalog.available" class="mx-auto flex min-h-[360px] max-w-[480px] flex-col items-center justify-center gap-4 text-center"><p class="text-label-s text-text-secondary">Consola no disponible</p><h2 class="text-headline-l">{{ application?.name ?? 'La aplicación' }} no publica una consola administrativa</h2><p class="text-body-l text-text-secondary">La administración de roles sigue disponible. Para ver métricas y acciones, la aplicación debe implementar la versión 2 del contrato con gqgate-spring-boot-starter.</p></section>
  <template v-else-if="catalog">
    <div v-if="hasPeriodMetrics" class="mt-8 flex flex-wrap items-end gap-4" role="group" aria-label="Periodo de las métricas">
      <label class="grid gap-2 text-label-l">Desde<input v-model="draft.from" type="date" class="h-[46px] rounded-md border border-border-outline bg-surface-card px-3 text-body-l" /></label>
      <label class="grid gap-2 text-label-l">Hasta<input v-model="draft.to" type="date" class="h-[46px] rounded-md border border-border-outline bg-surface-card px-3 text-body-l" /></label>
      <GButton variant="secondary" @click="vm.applyPeriod">Aplicar periodo</GButton>
      <p class="text-body-m text-text-secondary">Periodo vigente: {{ formatDay(period.from) }} – {{ formatDay(period.to) }} (hora de Lima)</p>
      <p v-if="periodError" role="alert" class="w-full text-body-m text-danger-base">{{ periodError }}</p>
    </div>
    <section v-for="section in sections" :key="section.title" class="mt-8"><h2 class="mb-4 text-label-s text-text-secondary">{{ section.title.toUpperCase() }}</h2><div class="grid gap-4 md:grid-cols-3"><MetricCard v-for="state in section.items" :key="state.metric.id" :state="state" @retry="vm.retry(state)" /></div></section>
    <ResourcePanel v-for="resource in catalog.resources" :key="resource.id" :application-id="applicationId" :resource="resource" />
    <p v-if="!catalog.metrics.length && !catalog.resources.length" class="py-12 text-center text-body-l text-text-secondary">La aplicación publica una consola sin métricas ni recursos.</p>
  </template>
</div></template>
