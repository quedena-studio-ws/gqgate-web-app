<script setup lang="ts">
import { useId, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import GAppContextHeader from '@/shared/components/GAppContextHeader.vue'
import GButton from '@/shared/components/GButton.vue'
import GNotice from '@/shared/components/GNotice.vue'
import GModal from '@/shared/components/GModal.vue'
import GInput from '@/shared/components/GInput.vue'
import GIcon from '@/shared/components/GIcon.vue'
import GListRow from '@/shared/components/GListRow.vue'
import GStatusDot from '@/shared/components/GStatusDot.vue'
import { useToast } from '@/shared/composables/useToast'
import { useApplicationConnection } from '../composables/useApplicationConnection'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { data, loading, error, status, lastCheck, fullLastCheck, checkedAt, checkReason, disabled, checkSucceeded, checkVisible, disableOpen, load, check, enable, disable, generatedToken, generating, hashOpen, copied, copyFallback, regenerateOpen, confirmationCode, connected, canRegenerate, generatedAtText, hashInstructions, openRegenerate, closeRegenerate, generateToken, copyHash, clearSensitive } = useApplicationConnection()
const hashPanelId = useId()
const hashInputId = useId()
onBeforeRouteLeave(clearSensitive)
watch(() => route.params.applicationId, id => { if (typeof id === 'string') void load(id) }, { immediate: true })
function navigateTab(tab: string) {
  if (tab === 'connection' || !data.value || disabled.value) return
  void router.push({ name: tab === 'users' ? 'application-users' : tab === 'console' ? 'application-console' : 'application-roles', params: { applicationId: data.value.id } })
}
async function confirmDisable() {
  if (await disable()) toast.show('Administración deshabilitada', 'info', `${data.value?.name} ya no se administra desde GQ Gate. Sus roles no cambiaron.`)
}
async function confirmGeneration() {
  if (await generateToken()) toast.show('Token generado', 'success', `Copia el hash y configúralo en ${data.value?.name}.`)
}
</script>
<template>
  <section class="pt-8">
    <p v-if="loading && !data" role="status">Cargando conexión…</p>
    <GNotice v-if="!data && error" tone="danger">{{ error.detail }}</GNotice>
    <template v-if="data">
      <GAppContextHeader tab="connection" :name="data.name" :code="data.code" :status="status.label" :tone="status.tone" :last-check="data.lastCheck ? lastCheck : undefined" class="!mb-8 [&>a]:px-3 [&>a]:py-2 [&>div]:items-end [&_[role=tab]]:py-2" :class="disabled ? '[&_[role=tab][aria-selected=false]]:opacity-40' : ''" @update:tab="navigateTab">
        <template #last-check><span class="text-body-m text-text-secondary">{{ data.lastCheck ? `Última comprobación ${lastCheck}` : 'Sin comprobar' }}</span></template>
        <template v-if="!disabled" #actions><GButton variant="secondary" :loading="loading" :disabled="!data.tokenConfigured" @click="check">Comprobar conexión</GButton></template>
      </GAppContextHeader>
      <GNotice v-if="error && !regenerateOpen && !checkVisible" class="mb-6" tone="danger">{{ error.detail }}</GNotice>
      <div v-if="disabled" class="mb-8">
        <GNotice class="!py-3 [&>span]:text-[16px] [&>span]:leading-5" tone="warning">La administración de {{ data.name }} está deshabilitada. GQ Gate no consulta ni cambia sus roles; la aplicación sigue funcionando con su autorización normal. Se conservan su configuración y su historial.</GNotice>
        <div class="mt-4 flex flex-wrap items-center gap-4"><GButton :loading="loading" :disabled="!data.tokenConfigured" @click="enable">Comprobar y habilitar</GButton><p class="text-body-m text-text-secondary">Se comprueba la conexión antes de habilitar. Si falla, sigue deshabilitada.</p></div>
        <GNotice v-if="error && checkVisible" class="mt-4" tone="danger">{{ error.detail }}<p v-if="data.lastCheck?.reason" class="mt-1">Motivo: {{ checkReason }}</p></GNotice>
      </div>
      <section v-if="checkVisible && !disabled" class="mb-8 grid gap-4 rounded-lg bg-surface-card p-6 shadow-elevation-card" aria-live="polite">
        <div class="flex flex-wrap items-center gap-3"><GStatusDot :tone="checkSucceeded ? 'success' : 'danger'" :label="checkSucceeded ? 'Comprobación correcta' : 'Comprobación con falla'" /><p v-if="data.lastCheck" class="text-body-m text-text-secondary">Comprobada el {{ checkedAt }}</p></div>
        <template v-if="checkSucceeded"><p class="text-body-m text-text-secondary">Solo se hicieron lecturas: no se modificó nada en la aplicación. {{ data.status === 'ENABLED' ? 'Los cambios de roles quedan habilitados.' : '' }}</p></template>
        <template v-else><p v-if="data.lastCheck?.reason || error" class="text-headline">Motivo: {{ checkReason }}</p><GNotice class="!py-3 [&>span]:text-[16px] [&>span]:leading-5" tone="warning">Los cambios de roles están desactivados mientras la comprobación falle. Las aplicaciones siguen funcionando con su autorización normal.</GNotice><GButton v-if="data.tokenConfigured" class="justify-self-start" @click="openRegenerate">Regenerar token</GButton></template>
      </section>
      <section class="rounded-lg bg-surface-card p-6 shadow-elevation-card">
        <header class="mb-4 border-b border-border-subtle pb-4"><h2 class="text-headline-m">Detalles de la conexión</h2><p class="mt-1 text-body-m text-text-secondary">Datos registrados de {{ data.name }}. El token no se muestra.</p></header>
        <dl class="grid gap-x-6 gap-y-6 [&_dt]:text-label-l md:grid-cols-2">
          <div><dt class="text-body-m text-text-secondary">Nombre</dt><dd class="mt-1 text-body-l">{{ data.name }}</dd></div>
          <div><dt class="text-body-m text-text-secondary">Código</dt><dd class="mt-1 text-mono-m">{{ data.code }}</dd></div>
          <div><dt class="text-body-m text-text-secondary">Dirección base</dt><dd class="mt-1 break-all text-mono-m">{{ data.baseUrl }}</dd></div>
          <div><dt class="text-body-m text-text-secondary">Tipo de conexión</dt><dd class="mt-1 text-body-l">Servicio administrativo estándar</dd></div>
          <div><dt class="text-body-m text-text-secondary">Token de integración</dt><dd class="mt-1 text-body-l">{{ data.tokenConfigured ? 'Configurado' : 'Pendiente' }}</dd></div>
          <div><dt class="text-body-m text-text-secondary">Última comprobación</dt><dd class="mt-1 text-body-l">{{ fullLastCheck }}</dd></div>
        </dl>
      </section>
      <section class="mt-8 rounded-lg bg-surface-card p-6 shadow-elevation-card" aria-labelledby="integration-token-title">
        <header class="mb-4 border-b border-border-subtle pb-4"><h2 id="integration-token-title" class="text-headline-m">Token de integración</h2><p class="mt-1 text-body-m text-text-secondary">GQ Gate lo envía a {{ data.name }} en cada consulta y cambio de roles.</p></header>
        <div v-if="!data.tokenConfigured" class="grid gap-4">
          <div class="flex flex-wrap items-center gap-3">
            <div class="flex min-h-[46px] min-w-0 flex-1 items-center gap-2 rounded-md border border-border-outline bg-surface-background px-3 text-text-secondary"><GIcon name="key" /><p class="text-body-l">{{ generating ? 'Generando token' : 'Sin token generado' }}</p></div>
            <GButton icon="key" :loading="generating" :disabled="loading" @click="confirmGeneration">{{ generating ? 'Generando' : 'Generar token' }}</GButton>
          </div>
          <p class="text-body-m text-text-secondary">La aplicación aún no tiene token. GQ Gate lo genera, lo guarda cifrado y nunca lo muestra.</p>
        </div>
        <template v-else>
          <div class="grid gap-3">
            <div class="flex flex-wrap items-center gap-3">
              <div class="flex min-h-[46px] min-w-[240px] flex-1 items-center gap-2 rounded-md border border-border-outline px-3 focus-within:shadow-glow-primary"><GIcon name="key" /><input aria-label="Token de integración" :value="'•'.repeat(32)" readonly class="min-w-0 flex-1 bg-transparent text-mono-m outline-none" /></div>
              <GButton variant="secondary" icon="autorenew" :disabled="loading || generating" aria-describedby="integration-token-regenerate-hint" @click="openRegenerate">Regenerar token</GButton>
            </div>
            <p class="text-body-m text-text-secondary">{{ generatedAtText || 'GQ Gate lo guarda cifrado y no lo muestra.' }}</p>
            <p id="integration-token-regenerate-hint" class="text-body-m text-text-secondary">Regenerarlo invalida el token actual y deshabilita la administración hasta que configures el nuevo hash en {{ data.name }}.</p>
          </div>
          <div v-if="generatedToken" class="mt-6 border-t border-border-subtle pt-4">
            <button type="button" :aria-expanded="hashOpen" :aria-controls="hashPanelId" class="inline-flex items-center gap-2 rounded-sm py-2 text-label-l focus-visible:outline-none focus-visible:shadow-glow-primary" @click="hashOpen = !hashOpen">Hash para la aplicación<GIcon :name="hashOpen ? 'expand_less' : 'expand_more'" /></button>
            <div v-if="hashOpen" :id="hashPanelId" class="mt-4 grid gap-4">
              <div class="flex items-center gap-2">
                <label :for="hashInputId" class="text-label-l">Hash SHA-256 del token</label>
                <span class="group relative inline-flex">
                  <button type="button" aria-label="Información del hash" :aria-describedby="hashInputId + '-info'" class="rounded-sm text-text-secondary focus-visible:outline-none focus-visible:shadow-glow-primary"><GIcon name="info" :size="16" /></button>
                  <span :id="hashInputId + '-info'" role="tooltip" class="pointer-events-none absolute bottom-full left-0 z-10 mb-2 hidden w-72 rounded-md bg-text-primary p-3 text-body-m text-surface-card shadow-elevation-floating group-hover:block group-focus-within:block">{{ hashInstructions }}</span>
                </span>
              </div>
              <div class="flex flex-wrap items-center gap-3"><input :id="hashInputId" :value="generatedToken.tokenSha256" readonly spellcheck="false" class="min-w-0 flex-1 select-text rounded-md border border-border-outline bg-surface-container p-3 text-mono-m outline-none focus:shadow-glow-primary" /><GButton variant="secondary" :icon="copied ? 'check' : 'content_copy'" @click="copyHash">{{ copied ? 'Copiado' : 'Copiar' }}</GButton></div>
              <p v-if="copyFallback" role="status" class="text-body-m text-text-secondary">Copia el hash manualmente</p>
              <GNotice tone="warning">Copia el hash ahora. Por seguridad no se vuelve a mostrar; si lo pierdes, tendrás que regenerar el token.</GNotice>
            </div>
          </div>
        </template>
      </section>
      <div v-if="data.lastCheck?.roleCardinality === 'SINGLE'" class="mt-8"><p class="text-body-m text-text-secondary">Cardinalidad</p><p class="mt-1 text-body-l">Un rol por usuario</p></div>
      <section class="mt-8"><h2 class="mb-2 text-label-s text-text-secondary">Gestionar</h2>
        <GListRow class="!border-b !py-3" title="Editar configuración" subtitle="Cambia el nombre, la dirección o el tipo de conexión. El código se conserva."><template #actions><GButton variant="secondary" size="sm" @click="router.push({ name: 'application-edit', params: { applicationId: data.id } })">Editar configuración</GButton></template></GListRow>
        <GListRow v-if="!disabled" class="!border-b !py-3" title="Deshabilitar administración" subtitle="Bloquea consultas y cambios desde GQ Gate. No revoca roles ni desactiva usuarios en la aplicación."><template #actions><GButton variant="danger-ghost" size="sm" @click="disableOpen = true">Deshabilitar administración</GButton></template></GListRow>
      </section>
      <GModal :open="regenerateOpen" :title="`¿Regenerar el token de ${data.name}?`" @close="closeRegenerate">
        <p v-if="connected">{{ data.name }} está conectada con el token actual. Al regenerarlo, el token actual deja de servir de inmediato y la administración de {{ data.name }} queda deshabilitada: GQ Gate no podrá consultar usuarios ni cambiar roles hasta que pegues el nuevo hash en GQGATE_TOKEN_SHA256, reinicies {{ data.name }} y uses Comprobar y habilitar. Los cambios de roles en curso pueden quedar sin confirmar.</p>
        <p v-else>{{ data.name }} aún no comprobó la conexión con el token actual. Si ya pegaste su hash en la aplicación, tendrás que reemplazarlo por el nuevo.</p>
        <div v-if="connected" class="mt-6 text-text-primary"><GInput v-model="confirmationCode" :label="`Escribe ${data.code} para confirmar`" autocomplete="off" :disabled="loading" @keydown.enter.prevent="confirmGeneration" /></div>
        <GNotice v-if="error" class="mt-4" tone="danger">{{ error.detail }}</GNotice>
        <template #actions><GButton variant="ghost" :disabled="loading" @click="closeRegenerate">Cancelar</GButton><GButton :variant="connected ? 'danger' : 'primary'" :disabled="!canRegenerate" :loading="generating" @click="confirmGeneration">{{ generating ? 'Generando' : 'Regenerar token' }}</GButton></template>
      </GModal>
      <GModal :open="disableOpen" title="¿Deshabilitar la administración?" primary-label="Deshabilitar administración" secondary-label="Cancelar" danger :loading="loading" @close="disableOpen = false" @secondary="disableOpen = false" @primary="confirmDisable">
        <p>GQ Gate dejará de consultar y cambiar los roles de {{ data.name }}. No se revocan roles ni se desactivan usuarios en la aplicación, y se conservan su configuración y su historial. Podrás habilitarla de nuevo cuando una comprobación sea correcta.</p>
        <GNotice v-if="error" class="mt-4" tone="danger">{{ error.detail }}</GNotice>
      </GModal>
    </template>
  </section>
</template>
