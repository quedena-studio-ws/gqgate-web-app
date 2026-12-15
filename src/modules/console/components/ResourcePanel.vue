<script setup lang="ts">
import { computed, onMounted } from 'vue'
import GButton from '@/shared/components/GButton.vue'
import GIcon from '@/shared/components/GIcon.vue'
import GPagination from '@/shared/components/GPagination.vue'
import GStatusDot from '@/shared/components/GStatusDot.vue'
import { useToast } from '@/shared/composables/useToast'
import type { ConsoleResource, FieldValue } from '../types/Console'
import { useResource } from '../composables/useResource'
import { formatCell } from '../composables/consoleFormat'
import ActionDialog from './ActionDialog.vue'
const props = defineProps<{ applicationId: string; resource: ConsoleResource }>()
const toast = useToast()
const vm = useResource(() => props.applicationId, () => props.resource)
const { data, loading, error, query, range, request, sending, outcome, requestError, collectionActions, itemActions, actionsFor } = vm
const subject = computed(() => request.value?.row ? String(request.value.row.values[props.resource.columns[0]!.id] ?? request.value.row.id) : null)
async function submit(fields: Record<string, FieldValue>) {
  const result = await vm.submit(fields)
  if (result?.status === 'CONFIRMED') { toast.show(result.message); vm.close() }
}
onMounted(vm.load)
</script>
<template>
  <section :aria-labelledby="`resource-${resource.id}`" class="mt-10">
    <header class="mb-4 flex flex-wrap items-end justify-between gap-4"><div><h2 :id="`resource-${resource.id}`" class="text-headline-l">{{ resource.title }}</h2><p v-if="resource.subtitle" class="mt-1 text-body-m text-text-secondary">{{ resource.subtitle }}</p></div><div class="flex gap-3"><GButton v-for="action in collectionActions" :key="action.id" :variant="action.danger ? 'danger' : 'primary'" icon="add" @click="vm.open(action)">{{ action.title }}</GButton></div></header>
    <div v-if="resource.searchable" class="relative mb-4 max-w-[480px]"><GIcon name="search" :size="16" class="absolute top-4 left-3 text-text-secondary" /><input v-model="query" :aria-label="`Buscar en ${resource.title}`" placeholder="Buscar" class="h-12 w-full rounded-md border border-border-outline bg-surface-card pr-3 pl-9 text-body-l outline-none focus:shadow-glow-primary" /></div>
    <p v-if="loading && !data" role="status" class="py-8 text-center text-text-secondary">Consultando la aplicación…</p>
    <div v-else-if="error" role="alert" class="flex flex-col items-start gap-3 py-6"><p class="text-body-m text-danger-base">No pudimos consultar {{ resource.title.toLowerCase() }}. No mostramos datos anteriores.</p><GButton variant="secondary" size="sm" icon="refresh" @click="vm.load">Reintentar</GButton></div>
    <template v-else-if="data">
      <p v-if="!data.content.length" class="py-8 text-center text-body-l text-text-secondary">{{ query ? `Ningún registro coincide con «${query}».` : 'No hay registros.' }}</p>
      <div v-else class="overflow-x-auto rounded-lg border border-border-subtle bg-surface-card">
        <table class="w-full text-left text-body-m"><thead><tr><th v-for="column in resource.columns" :key="column.id" class="border-b border-border-subtle px-4 py-3 text-label-m text-text-secondary">{{ column.label }}</th><th v-if="itemActions.length" class="border-b border-border-subtle px-4 py-3"><span class="sr-only">Acciones</span></th></tr></thead>
          <tbody><tr v-for="row in data.content" :key="row.id"><td v-for="column in resource.columns" :key="column.id" class="border-b border-border-subtle px-4 py-3"><GStatusDot v-if="column.type === 'STATUS'" :label="formatCell(row.values[column.id] ?? null, column.type)" /><template v-else>{{ formatCell(row.values[column.id] ?? null, column.type) }}</template></td><td v-if="itemActions.length" class="border-b border-border-subtle px-4 py-3 text-right"><div v-if="actionsFor(row).length" class="flex justify-end gap-2"><GButton v-for="action in actionsFor(row)" :key="action.id" size="sm" :variant="action.danger ? 'danger-ghost' : 'secondary'" :aria-label="`${action.title}: ${formatCell(row.values[resource.columns[0]!.id] ?? row.id, 'TEXT')}`" @click="vm.open(action, row)">{{ action.title }}</GButton></div></td></tr></tbody></table>
      </div>
      <div v-if="data.totalPages > 1 || data.content.length" class="mt-4 flex flex-wrap items-center justify-between gap-4"><p class="text-body-m text-text-secondary">{{ range }}</p><GPagination :page="data.page" :total-pages="data.totalPages" :loading="loading" @update:page="vm.setPage" /></div>
    </template>
    <ActionDialog v-if="request" :action="request.action" :subject="subject" :sending="sending" :outcome="outcome" :request-error="requestError" @close="vm.close" @submit="submit" />
  </section>
</template>
