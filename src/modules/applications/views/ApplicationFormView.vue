<script setup lang="ts">
import { computed, watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import GBackLink from '@/shared/components/GBackLink.vue'
import GPageHeader from '@/shared/components/GPageHeader.vue'
import GInput from '@/shared/components/GInput.vue'
import GButton from '@/shared/components/GButton.vue'
import GNotice from '@/shared/components/GNotice.vue'
import { useToast } from '@/shared/composables/useToast'
import { useApplicationForm } from '../composables/useApplicationForm'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const id = computed(() => typeof route.params.applicationId === 'string' ? route.params.applicationId : undefined)
const editing = computed(() => !!id.value)
const { data, form, loading, error, fieldErrors, load, save } = useApplicationForm(() => id.value)
const backPath = computed(() => editing.value ? router.resolve({ name: 'application-connection', params: { applicationId: id.value } }).href : '/applications')
async function submit() {
  const saved = await save()
  if (!saved) return
  toast.show(editing.value ? 'Configuración guardada' : 'Aplicación registrada', 'success', editing.value ? `Se guardaron los cambios de ${saved.name}.` : `${saved.name} se guardó con su credencial cifrada.`)
  await router.push(editing.value ? { name: 'application-connection', params: { applicationId: saved.id } } : { name: 'applications' })
}
watch(id, load, { immediate: true })
onBeforeUnmount(() => { form.value.credential = '' })
</script>
<template>
  <section class="max-w-[840px]">
    <GBackLink :to="backPath" :label="editing ? data?.name ?? 'Aplicación' : 'Aplicaciones'" class="mb-4 px-4 py-3" />
    <GPageHeader class="!mb-4" :eyebrow="editing ? 'Conexión' : undefined" :title="editing ? 'Editar configuración' : 'Registrar aplicación'" :subtitle="editing ? `${data?.name ?? 'Aplicación'} · actualiza cómo GQ Gate se conecta a esta aplicación.` : 'Conecta una aplicación para administrar sus roles desde GQ Gate.'" />
    <p v-if="loading && editing && !data" role="status">Cargando configuración…</p>
    <GNotice v-else-if="editing && !data && error" tone="danger">{{ error.detail }}</GNotice>
    <form v-else novalidate class="grid gap-4" @submit.prevent="submit">
      <GNotice v-if="error && !editing" class="!py-3 [&>span]:text-[16px] [&>span]:leading-5" tone="danger">No se registró la aplicación. Corrige los campos marcados; no se envió ninguna solicitud a la aplicación.<p v-if="!Object.keys(fieldErrors).length" class="mt-1">{{ error.detail }}</p></GNotice>
      <div class="grid items-start gap-x-6 gap-y-4 md:grid-cols-2">
        <div v-if="editing" class="text-body-m text-text-secondary"><p>Código</p><p class="mt-1 text-mono-m text-text-primary">{{ form.code }}</p><p class="mt-1">El código y el identificador se conservan; no se pueden cambiar.</p></div>
        <GInput v-else v-model="form.code" label="Código" placeholder="app_nombre_entorno" helper="Único para cada aplicación. No se puede cambiar después." :error="fieldErrors.code" :maxlength="80" mono autocomplete="off" />
        <GInput v-model="form.name" label="Nombre" placeholder="Nombre visible de la aplicación" :error="fieldErrors.name" :maxlength="150" />
        <GInput v-model="form.baseUrl" label="Dirección base" placeholder="https://" helper="Debe ser un destino permitido." :error="fieldErrors.baseUrl" mono />
        <div class="text-body-m text-text-secondary"><p>Conector</p><p class="mt-1 text-mono-m text-text-primary">STANDARD</p></div>
        <div v-if="!editing" class="md:col-span-2"><GInput v-model="form.credential" label="Credencial" type="password" placeholder="Pega la credencial que te dio la aplicación" helper="Se guarda cifrada y no se vuelve a mostrar." :error="fieldErrors.credential" mono autocomplete="new-password" /></div>
        <GInput v-model="form.readTimeout" label="Espera de lectura (ms) · opcional" placeholder="3000" :error="fieldErrors.readTimeout" inputmode="numeric" mono />
        <GInput v-model="form.writeTimeout" label="Espera de cambios (ms) · opcional" placeholder="5000" :error="fieldErrors.writeTimeout" inputmode="numeric" mono />
      </div>
      <GNotice v-if="editing && error" class="!py-3 [&>span]:text-[16px] [&>span]:leading-5" tone="danger">No se guardó la configuración. Se conserva la conexión anterior y no se enviaron solicitudes al destino rechazado.<p v-if="!Object.keys(fieldErrors).length" class="mt-1">{{ error.detail }}</p></GNotice>
      <GNotice v-else-if="editing" class="!py-3 [&>span]:text-[16px] [&>span]:leading-5"><p class="text-text-secondary">Si cambias la dirección o el tipo de conexión, no se trasladan usuarios, roles ni asignaciones. Antes de hacer cambios de roles se comprobará la nueva conexión.</p></GNotice>
      <GNotice v-else class="!py-3 [&>span]:text-[16px] [&>span]:leading-5"><p class="text-text-secondary">Al registrar, guardamos la conexión y la credencial cifrada. No se crean usuarios, roles ni asignaciones en la aplicación.</p></GNotice>
      <div class="mt-2 flex items-center gap-3"><GButton type="submit" :loading="loading">{{ editing ? (fieldErrors.baseUrl ? 'Corregir dirección' : 'Guardar configuración') : 'Registrar aplicación' }}</GButton><GButton variant="ghost" :disabled="loading" @click="router.push(backPath)">Cancelar</GButton></div>
    </form>
  </section>
</template>
