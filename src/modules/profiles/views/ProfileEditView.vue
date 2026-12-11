<script setup lang="ts">
import { onMounted } from 'vue'
import GBackLink from '@/shared/components/GBackLink.vue'
import GPageHeader from '@/shared/components/GPageHeader.vue'
import GInput from '@/shared/components/GInput.vue'
import GButton from '@/shared/components/GButton.vue'
import GIcon from '@/shared/components/GIcon.vue'
import GNotice from '@/shared/components/GNotice.vue'
import CountrySelector from '../components/CountrySelector.vue'
import { useProfile } from '../composables/useProfile'
const { data, firstName, lastName, countryCode, selectedCountry, roleLabel, loading, saving, error, fieldErrors, selectorOpen, load, save, selectCountry } = useProfile()
onMounted(load)
</script>
<template>
 <div class="mb-8 pt-3 pl-4"><GBackLink to="/profile" label="Mi perfil" /></div>
 <GPageHeader eyebrow="CUENTA" title="Editar perfil" :subtitle="error && Object.keys(fieldErrors).length ? error : 'Cambia tus nombres y tu país.'" />
 <p v-if="loading" role="status" class="text-body-l text-text-secondary">Cargando perfil…</p>
 <GNotice v-else-if="!data && error" tone="danger">{{ error }} <GButton variant="ghost" @click="load">Reintentar</GButton></GNotice>
 <form v-else-if="data" class="max-w-[840px]" @submit.prevent="save">
  <GNotice v-if="error && !Object.keys(fieldErrors).length" tone="danger" class="mb-6">{{ error }}</GNotice>
  <div class="grid items-start gap-6 sm:grid-cols-[1fr_1fr_220px]">
   <GInput v-model="firstName" label="Nombres" autocomplete="given-name" helper="Hasta 150 caracteres." :error="fieldErrors.firstName" :disabled="saving" />
   <GInput v-model="lastName" label="Apellidos" autocomplete="family-name" helper="Hasta 150 caracteres." :error="fieldErrors.lastName" :disabled="saving" />
   <div class="grid gap-2"><label id="country-label" class="text-label-l">País</label><button type="button" aria-labelledby="country-label country-value" aria-haspopup="dialog" :aria-expanded="selectorOpen" :aria-invalid="!!fieldErrors.countryCode" :aria-describedby="fieldErrors.countryCode ? 'country-error' : undefined" :disabled="saving" class="flex h-[46px] items-center justify-between rounded-md border bg-surface-card px-3 text-body-l outline-none focus-visible:shadow-glow-primary" :class="fieldErrors.countryCode ? 'border-danger-base' : 'border-border-outline'" @click="selectorOpen = true"><span id="country-value">{{ countryCode ? selectedCountry : 'Selecciona un país' }}</span><GIcon name="expand_more" :size="16" /></button><p v-if="fieldErrors.countryCode" id="country-error" role="alert" class="text-body-m text-danger-base">{{ fieldErrors.countryCode }}</p></div>
  </div>
  <section class="mt-8"><h2 class="text-label-s text-text-secondary">NO EDITABLE</h2><dl class="mt-3"><dt class="text-body-m text-text-secondary">Rol de plataforma</dt><dd class="mt-1 text-body-l">{{ roleLabel }}</dd></dl></section>
  <footer class="mt-8 flex items-center gap-3"><GButton type="submit" :loading="saving">Guardar cambios</GButton><RouterLink :to="{ name: 'profile' }" class="rounded-md px-4 py-3 text-label-l text-text-secondary focus-visible:shadow-glow-primary">Cancelar</RouterLink></footer>
 </form>
 <CountrySelector v-if="selectorOpen" :selected="countryCode" @close="selectorOpen = false" @select="selectCountry" />
</template>
