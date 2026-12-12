<script setup lang="ts">
import { onMounted } from 'vue'
import GPageHeader from '@/shared/components/GPageHeader.vue'
import GButton from '@/shared/components/GButton.vue'
import GIcon from '@/shared/components/GIcon.vue'
import GNotice from '@/shared/components/GNotice.vue'
import { useProfile } from '../composables/useProfile'
const { data, loading, error, fullName, countryName, roleLabel, load } = useProfile()
onMounted(load)
</script>
<template>
 <GPageHeader eyebrow="CUENTA" title="Mi perfil" subtitle="Tus datos y tu rol en la plataforma." />
 <p v-if="loading" role="status" class="text-body-l text-text-secondary">Cargando perfil…</p>
 <GNotice v-else-if="error" tone="danger">{{ error }} <GButton variant="ghost" @click="load">Reintentar</GButton></GNotice>
 <template v-else-if="data">
  <section class="max-w-[840px] rounded-lg bg-surface-card p-6 shadow-elevation-card">
   <header class="flex items-center justify-between gap-4 border-b border-border-subtle pb-4"><div><h2 class="text-headline-m">Mis datos</h2><p class="mt-1 text-body-m text-text-secondary">Así aparece tu cuenta en GQ Gate.</p></div><RouterLink :to="{ name: 'profile-edit' }" class="inline-flex min-h-[34px] items-center gap-2 rounded-md border border-border-outline bg-surface-card px-3 py-1.5 text-label-l outline-none hover:bg-surface-container focus-visible:shadow-glow-primary"><GIcon name="edit" :size="16" />Editar perfil</RouterLink></header>
   <dl class="mt-4 grid gap-6 sm:grid-cols-2"><div><dt class="text-body-m text-text-secondary">Nombres</dt><dd class="mt-1 text-body-l">{{ fullName }}</dd></div><div><dt class="text-body-m text-text-secondary">País</dt><dd class="mt-1 text-body-l">{{ countryName }}</dd></div><div class="sm:col-start-2"><dt class="text-body-m text-text-secondary">Rol de plataforma</dt><dd class="mt-1 text-body-l">{{ roleLabel }}</dd></div></dl>
  </section>
  <section class="mt-6 max-w-[840px]"><h2 class="text-label-s text-text-secondary">QUÉ PUEDES CAMBIAR</h2><p class="mt-2 text-body-m text-text-secondary">Puedes editar tus nombres y tu país. Tu correo y tu rol de plataforma los define tu cuenta y no se cambian desde aquí.</p></section>
 </template>
</template>
