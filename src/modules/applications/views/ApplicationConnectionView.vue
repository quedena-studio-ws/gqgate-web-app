<script setup lang="ts">
import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import GAppContextHeader from '@/shared/components/GAppContextHeader.vue'
import GButton from '@/shared/components/GButton.vue'
import GNotice from '@/shared/components/GNotice.vue'
import GModal from '@/shared/components/GModal.vue'
import GInput from '@/shared/components/GInput.vue'
import GListRow from '@/shared/components/GListRow.vue'
import GStatusDot from '@/shared/components/GStatusDot.vue'
import { useToast } from '@/shared/composables/useToast'
import { useApplicationConnection } from '../composables/useApplicationConnection'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { data, loading, error, status, lastCheck, fullLastCheck, checkedAt, checkReason, disabled, checkSucceeded, checkVisible, credentialOpen, credential, credentialRejected, credentialError, disableOpen, load, check, enable, disable, openCredential, closeCredential, replaceCredential } = useApplicationConnection()
watch(() => route.params.applicationId, id => { if (typeof id === 'string') void load(id) }, { immediate: true })
function navigateTab(tab: string) {
  if (tab === 'connection' || !data.value || disabled.value) return
  void router.push({ name: tab === 'users' ? 'application-users' : 'application-roles', params: { applicationId: data.value.id } })
}
async function confirmDisable() {
  if (await disable()) toast.show('Administración deshabilitada', 'info', `${data.value?.name} ya no se administra desde GQ Gate. Sus roles no cambiaron.`)
}
async function confirmCredential() {
  if (await replaceCredential()) toast.show('Credencial reemplazada', 'success', `Se verificó y guardó la nueva credencial de ${data.value?.name}.`)
}
</script>
<template>
  <section class="pt-8">
    <p v-if="loading && !data" role="status">Cargando conexión…</p>
    <GNotice v-if="!data && error" tone="danger">{{ error.detail }}</GNotice>
    <template v-if="data">
      <GAppContextHeader tab="connection" :name="data.name" :code="data.code" :status="status.label" :tone="status.tone" :last-check="data.lastCheck ? lastCheck : undefined" class="!mb-8 [&>a]:px-3 [&>a]:py-2 [&>div]:items-end [&_[role=tab]]:py-2" :class="disabled ? '[&_[role=tab][aria-selected=false]]:opacity-40' : ''" @update:tab="navigateTab">
        <template v-if="!disabled" #actions><GButton variant="secondary" :loading="loading" @click="check">Comprobar conexión</GButton></template>
      </GAppContextHeader>
      <GNotice v-if="error && !credentialOpen && !checkVisible" class="mb-6" tone="danger">{{ error.detail }}</GNotice>
      <div v-if="disabled" class="mb-8">
        <GNotice class="!py-3 [&>span]:text-[16px] [&>span]:leading-5" tone="warning">La administración de {{ data.name }} está deshabilitada. GQ Gate no consulta ni cambia sus roles; la aplicación sigue funcionando con su autorización normal. Se conservan su configuración y su historial.</GNotice>
        <div class="mt-4 flex flex-wrap items-center gap-4"><GButton :loading="loading" @click="enable">Comprobar y habilitar</GButton><p class="text-body-m text-text-secondary">Se comprueba la conexión antes de habilitar. Si falla, sigue deshabilitada.</p></div>
        <GNotice v-if="error && checkVisible" class="mt-4" tone="danger">{{ error.detail }}<p v-if="data.lastCheck?.reason" class="mt-1">Motivo: {{ checkReason }}</p></GNotice>
      </div>
      <section v-if="checkVisible && !disabled" class="mb-8 grid gap-4 rounded-lg bg-surface-card p-6 shadow-elevation-card" aria-live="polite">
        <div class="flex flex-wrap items-center gap-3"><GStatusDot :tone="checkSucceeded ? 'success' : 'danger'" :label="checkSucceeded ? 'Comprobación correcta' : 'Comprobación con falla'" /><p v-if="data.lastCheck" class="text-body-m text-text-secondary">Comprobada el {{ checkedAt }}</p></div>
        <template v-if="checkSucceeded"><p class="text-body-m text-text-secondary">Solo se hicieron lecturas: no se modificó nada en la aplicación. {{ data.status === 'ENABLED' ? 'Los cambios de roles quedan habilitados.' : '' }}</p></template>
        <template v-else><p v-if="data.lastCheck?.reason || error" class="text-headline">Motivo: {{ checkReason }}</p><GNotice class="!py-3 [&>span]:text-[16px] [&>span]:leading-5" tone="warning">Los cambios de roles están desactivados mientras la comprobación falle. Las aplicaciones siguen funcionando con su autorización normal.</GNotice><GButton class="justify-self-start" @click="openCredential">Reemplazar credencial</GButton></template>
      </section>
      <section class="rounded-lg bg-surface-card p-6 shadow-elevation-card">
        <header class="mb-4 border-b border-border-subtle pb-4"><h2 class="text-headline-m">Detalles de la conexión</h2><p class="mt-1 text-body-m text-text-secondary">Datos registrados de {{ data.name }}. La credencial no se muestra.</p></header>
        <dl class="grid gap-x-6 gap-y-6 [&_dt]:text-label-l md:grid-cols-2">
          <div><dt class="text-body-m text-text-secondary">Nombre</dt><dd class="mt-1 text-body-l">{{ data.name }}</dd></div>
          <div><dt class="text-body-m text-text-secondary">Código</dt><dd class="mt-1 text-mono-m">{{ data.code }}</dd></div>
          <div><dt class="text-body-m text-text-secondary">Dirección base</dt><dd class="mt-1 break-all text-mono-m">{{ data.baseUrl }}</dd></div>
          <div><dt class="text-body-m text-text-secondary">Tipo de conexión</dt><dd class="mt-1 text-body-l">Servicio administrativo estándar</dd></div>
          <div><dt class="text-body-m text-text-secondary">Credencial</dt><dd class="mt-1 text-body-l">Configurada</dd></div>
          <div><dt class="text-body-m text-text-secondary">Última comprobación</dt><dd class="mt-1 text-body-l">{{ fullLastCheck }}</dd></div>
        </dl>
      </section>
      <div v-if="data.lastCheck?.roleCardinality === 'SINGLE'" class="mt-8"><p class="text-body-m text-text-secondary">Cardinalidad</p><p class="mt-1 text-body-l">Un rol por usuario</p></div>
      <section class="mt-8"><h2 class="mb-2 text-label-s text-text-secondary">Gestionar</h2>
        <GListRow class="!border-b !py-3" title="Editar configuración" subtitle="Cambia el nombre, la dirección o el tipo de conexión. El código se conserva."><template #actions><GButton variant="secondary" size="sm" @click="router.push({ name: 'application-edit', params: { applicationId: data.id } })">Editar configuración</GButton></template></GListRow>
        <GListRow class="!border-b !py-3" title="Reemplazar credencial" subtitle="Usa una nueva credencial emitida por la aplicación. Se verifica antes de guardarla."><template #actions><GButton variant="secondary" size="sm" @click="openCredential">Reemplazar credencial</GButton></template></GListRow>
        <GListRow v-if="!disabled" class="!border-b !py-3" title="Deshabilitar administración" subtitle="Bloquea consultas y cambios desde GQ Gate. No revoca roles ni desactiva usuarios en la aplicación."><template #actions><GButton variant="danger-ghost" size="sm" @click="disableOpen = true">Deshabilitar administración</GButton></template></GListRow>
      </section>
      <GModal :open="credentialOpen" :title="credentialRejected ? 'No se reemplazó la credencial' : 'Reemplazar credencial'" :primary-label="credentialRejected ? 'Volver a comprobar' : 'Verificar y reemplazar'" secondary-label="Cancelar" :loading="loading" @close="closeCredential" @secondary="closeCredential" @primary="confirmCredential">
        <p v-if="credentialRejected">{{ data.name }} rechazó la nueva credencial durante la comprobación de lectura. Se conserva la credencial anterior y no cambió la configuración. Pega una nueva credencial emitida por la aplicación para volver a comprobar.</p>
        <p v-else>Pega la nueva credencial que emitió {{ data.name }}. Antes de guardarla se verifica con una lectura en la aplicación; si no la acepta, se conserva la actual. GQ Gate no revoca la credencial anterior: eso se hace en la aplicación.</p>
        <div class="mt-6 text-text-primary"><GInput v-model="credential" label="Nueva credencial" type="password" placeholder="Pega la nueva credencial" helper="Se guarda cifrada y no se vuelve a mostrar." :error="credentialError ?? undefined" mono autocomplete="new-password" @keydown.enter.prevent="confirmCredential" /></div>
      </GModal>
      <GModal :open="disableOpen" title="¿Deshabilitar la administración?" primary-label="Deshabilitar administración" secondary-label="Cancelar" danger :loading="loading" @close="disableOpen = false" @secondary="disableOpen = false" @primary="confirmDisable">
        <p>GQ Gate dejará de consultar y cambiar los roles de {{ data.name }}. No se revocan roles ni se desactivan usuarios en la aplicación, y se conservan su configuración y su historial. Podrás habilitarla de nuevo cuando una comprobación sea correcta.</p>
        <GNotice v-if="error" class="mt-4" tone="danger">{{ error.detail }}</GNotice>
      </GModal>
    </template>
  </section>
</template>
