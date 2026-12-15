<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import GButton from '@/shared/components/GButton.vue'
import GInput from '@/shared/components/GInput.vue'
import GModal from '@/shared/components/GModal.vue'
import GNotice from '@/shared/components/GNotice.vue'
import GSelect from '@/shared/components/GSelect.vue'
import type { ApiError } from '@/shared/http/httpClient'
import type { ActionOutcome, ConsoleAction, FieldValue } from '../types/Console'
import { limaDateTime } from '../composables/consoleFormat'
const props = defineProps<{ action: ConsoleAction; subject: string | null; sending: boolean; outcome: ActionOutcome | null; requestError: ApiError | null }>()
const emit = defineEmits<{ close: []; submit: [fields: Record<string, FieldValue>] }>()
const values = ref<Record<string, string>>({})
const checks = ref<Record<string, boolean>>({})
const localErrors = ref<Record<string, string>>({})
const confirming = ref(false)
watch(() => props.action, action => {
  values.value = Object.fromEntries(action.fields.filter(f => f.type !== 'BOOLEAN').map(f => [f.id, '']))
  checks.value = Object.fromEntries(action.fields.filter(f => f.type === 'BOOLEAN').map(f => [f.id, false]))
  localErrors.value = {}; confirming.value = false
}, { immediate: true })
const remoteErrors = computed(() => props.outcome?.status === 'REJECTED' ? props.outcome.fieldErrors : props.requestError?.fieldErrors ?? {})
const errorFor = (id: string) => localErrors.value[id] ?? remoteErrors.value[id]
const uncertain = computed(() => props.outcome?.status === 'UNCERTAIN')
function collect(): Record<string, FieldValue> | null {
  const errors: Record<string, string> = {}
  const fields: Record<string, FieldValue> = {}
  for (const field of props.action.fields) {
    if (field.type === 'BOOLEAN') { fields[field.id] = checks.value[field.id] ?? false; continue }
    const raw = (values.value[field.id] ?? '').trim()
    if (!raw) { if (field.required) errors[field.id] = 'Este campo es obligatorio'; continue }
    if (field.type === 'NUMBER') {
      const number = Number(raw)
      if (!Number.isFinite(number)) { errors[field.id] = 'Debe ser un número'; continue }
      fields[field.id] = number
    } else if (field.type === 'ENUM') {
      if (!field.options.includes(raw)) { errors[field.id] = 'Opción no válida'; continue }
      fields[field.id] = raw
    } else if (field.type === 'DATETIME') fields[field.id] = limaDateTime(raw)
    else fields[field.id] = raw
  }
  localErrors.value = errors
  return Object.keys(errors).length ? null : fields
}
function send() {
  const fields = collect()
  if (!fields) return
  if (props.action.danger && !confirming.value) { confirming.value = true; return }
  emit('submit', fields)
}
</script>
<template>
  <GModal :open="true" :title="action.title" @close="emit('close')">
    <p v-if="subject" class="mb-4 text-body-m">Registro: <span class="text-mono-m">{{ subject }}</span></p>
    <GNotice v-if="uncertain" tone="warning" title="Resultado por confirmar">{{ outcome?.message }}</GNotice>
    <GNotice v-else-if="outcome?.status === 'REJECTED'" tone="danger" title="La aplicación rechazó la acción">{{ outcome.message }}</GNotice>
    <GNotice v-else-if="requestError" tone="danger" title="No se pudo enviar la acción">{{ requestError.detail }}</GNotice>
    <div v-if="confirming && !uncertain" class="mt-4 grid gap-3"><GNotice tone="warning" title="Confirma la acción">{{ action.confirmation }}</GNotice></div>
    <form v-else-if="!uncertain" class="mt-4 grid gap-4" novalidate @submit.prevent="send">
      <p v-if="!action.fields.length" class="text-body-m">Esta acción no requiere datos adicionales.</p>
      <template v-for="field in action.fields" :key="field.id">
        <GSelect v-if="field.type === 'ENUM'" v-model="values[field.id]" :label="field.label + (field.required ? '' : ' (opcional)')" :options="field.options.map(o => ({ value: o, label: o }))" placeholder="Elige una opción" :error="errorFor(field.id)" />
        <label v-else-if="field.type === 'BOOLEAN'" class="flex items-center gap-3 text-label-l"><input v-model="checks[field.id]" type="checkbox" class="size-4" />{{ field.label }}</label>
        <GInput v-else v-model="values[field.id]" :label="field.label + (field.required ? '' : ' (opcional)')" :type="field.type === 'NUMBER' ? 'number' : field.type === 'DATE' ? 'date' : field.type === 'DATETIME' ? 'datetime-local' : 'text'" :helper="field.type === 'DATETIME' ? 'Hora de Lima' : undefined" :error="errorFor(field.id)" />
      </template>
    </form>
    <template #actions>
      <template v-if="uncertain"><GButton variant="secondary" @click="emit('close')">Cerrar</GButton></template>
      <template v-else-if="confirming"><GButton variant="ghost" @click="confirming = false">Cancelar</GButton><GButton variant="danger" :loading="sending" @click="send">Confirmar</GButton></template>
      <template v-else><GButton variant="ghost" @click="emit('close')">Cancelar</GButton><GButton :variant="action.danger ? 'danger' : 'primary'" :loading="sending" @click="send">{{ action.title }}</GButton></template>
    </template>
  </GModal>
</template>
