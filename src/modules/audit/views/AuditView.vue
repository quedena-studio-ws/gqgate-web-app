<script setup lang="ts">
import { onMounted } from 'vue'
import GPageHeader from '@/shared/components/GPageHeader.vue'
import GButton from '@/shared/components/GButton.vue'
import GStatusDot from '@/shared/components/GStatusDot.vue'
import GIcon from '@/shared/components/GIcon.vue'
import GNotice from '@/shared/components/GNotice.vue'
import GPagination from '@/shared/components/GPagination.vue'
import GModal from '@/shared/components/GModal.vue'
import GInput from '@/shared/components/GInput.vue'
import AuditFilter from '../components/AuditFilter.vue'
import { useAudit } from '../composables/useAudit'
import { useAuditDateRange } from '../composables/useAuditDateRange'
import { actionOptions, resultOptions } from '../types/AuditEvent'
const { filters, page, size, rows, totalElements, totalPages, loading, error, optionsError, dateLabel, actorOptions, applicationOptions, initialize, load, loadOptions, applyFilter, applyRange, clearFilters, setPage } = useAudit()
const { from, to, custom, error: rangeError, select, submit } = useAuditDateRange(applyRange)
onMounted(() => { void initialize(); void loadOptions() })
</script>
<template>
  <GPageHeader title="Auditoría" subtitle="Solo muestra lo que se hizo desde GQ Gate, no los cambios hechos directamente en cada aplicación." class="!mb-8" />
  <div class="mb-8 grid gap-4 md:grid-cols-[1.215fr_1fr_1fr_1fr_1fr]">
    <AuditFilter label="Fecha" :value="dateLabel" :options="[{ value: 'week', label: 'Últimos 7 días' }, { value: 'custom', label: filters.from && filters.to ? dateLabel : 'Elegir periodo' }]" @select="select" />
    <AuditFilter label="Actor" :value="filters.actorId" :options="actorOptions" @select="applyFilter('actorId', $event)" />
    <AuditFilter label="Aplicación" :value="filters.applicationId" :options="applicationOptions" @select="applyFilter('applicationId', $event)" />
    <AuditFilter label="Tipo de operación" title="Acción" :value="filters.action" :options="actionOptions.slice(0, 4)" @select="applyFilter('action', $event)" />
    <AuditFilter label="Resultado" :value="filters.result" :options="resultOptions.slice(0, 5)" @select="applyFilter('result', $event)" />
  </div>
  <GNotice v-if="optionsError" tone="warning" class="mb-4">{{ optionsError }}</GNotice>
  <GNotice v-if="error" tone="danger">{{ error }}<GButton variant="ghost" @click="load">Reintentar</GButton></GNotice>
  <p v-else-if="loading" role="status" class="py-16 text-center text-body-l text-text-secondary">Cargando eventos…</p>
  <template v-else-if="rows.length">
    <p class="mb-2 text-label-s text-text-secondary">{{ totalElements }} EVENTOS · MÁS RECIENTES PRIMERO</p>
    <ul aria-label="Eventos de auditoría">
      <li v-for="row in rows" :key="row.id" class="flex min-h-[72px] flex-wrap items-center gap-6 border-b border-border-subtle px-4 py-3 md:flex-nowrap">
        <span aria-hidden="true" class="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-container text-label-m text-text-secondary">{{ row.initials }}</span>
        <div class="min-w-0 flex-1"><p class="truncate text-body-l" :title="row.title">{{ row.title }}</p><p class="mt-1 truncate text-body-m text-text-secondary" :title="row.subtitle">{{ row.subtitle }}</p></div>
        <time class="w-[200px] shrink-0 text-mono-m text-text-secondary">{{ row.time }}</time>
        <GStatusDot class="w-[194px] shrink-0" :tone="row.tone" :label="row.result" />
        <RouterLink v-if="row.changeId" :to="$router.hasRoute('access-change') ? { name: 'access-change', params: { changeId: row.changeId } } : '/access-changes/' + encodeURIComponent(row.changeId)" class="flex w-[114px] shrink-0 items-center gap-2 rounded-sm text-mono-m text-text-secondary outline-none hover:text-primary-base focus-visible:shadow-glow-primary"><span class="truncate" :title="row.correlationId">{{ row.correlationId }}</span><GIcon name="arrow_forward" :size="16" /></RouterLink>
        <span v-else class="w-[114px] shrink-0 truncate text-mono-m text-text-secondary" :title="row.correlationId">{{ row.correlationId }}</span>
      </li>
    </ul>
    <footer class="mt-6 flex flex-wrap items-center justify-between gap-4 px-4 text-body-m text-text-secondary"><span>Mostrando {{ page * size + 1 }}–{{ Math.min((page + 1) * size, totalElements) }} de {{ totalElements }} eventos</span><GPagination :page="page" :total-pages="totalPages" :loading="loading" @update:page="setPage" /></footer>
  </template>
  <section v-else class="flex min-h-[488px] flex-col items-center justify-center text-center">
    <p class="mb-4 text-label-s text-text-secondary">SIN EVENTOS</p>
    <h2 class="text-headline-l">No hay eventos en este periodo</h2>
    <p class="mt-4 max-w-[416px] text-body-l text-text-secondary">Con estos filtros no hay acciones registradas desde GQ Gate. Prueba con otro periodo o quita algún filtro. Esto no indica un problema con las aplicaciones.</p>
    <GButton variant="secondary" icon="close" class="mt-10" @click="clearFilters">Limpiar filtros</GButton>
  </section>
  <GModal :open="custom" title="Fecha" primary-label="Aplicar" secondary-label="Cancelar" @close="custom = false" @secondary="custom = false" @primary="submit">
    <div class="grid gap-4"><GInput v-model="from" label="Desde" type="date" /><GInput v-model="to" label="Hasta" type="date" :error="rangeError ?? undefined" /></div>
  </GModal>
</template>
