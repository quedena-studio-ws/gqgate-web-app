<script setup lang="ts">
import GButton from '@/shared/components/GButton.vue'
import GIcon from '@/shared/components/GIcon.vue'
import { useSignIn } from '../composables/useSignIn'
const { email, password, loading, error, invalidCredentials, submit } = useSignIn()
</script>
<template>
 <main class="grid min-h-screen lg:grid-cols-[56.25%_43.75%]">
  <section class="flex flex-col justify-between gap-16 p-8 lg:p-16 lg:pt-12">
   <div><div class="flex items-center gap-3 text-display"><img src="/brand-mark.svg" width="40" height="40" alt="" /><span>GQ<span class="font-normal text-text-secondary">Gate</span></span></div><p class="mt-1 text-body-m text-text-secondary">by Quedena Studio</p></div>
   <div><img src="/brand-mark.svg" width="128" height="128" alt="" class="mb-8" /><h2 class="max-w-[580px] text-display">Administra los roles de tus aplicaciones desde un solo lugar.</h2><p class="mt-4 text-body-l text-text-secondary">Administra los roles de todas tus aplicaciones desde un solo lugar, sin tocar sus datos.</p></div>
  </section>
  <section class="flex items-center justify-center bg-surface-card px-8 py-16 lg:px-16">
   <form class="grid w-full gap-6" @submit.prevent="submit">
    <header><h1 class="text-headline-l">Iniciar sesión</h1><p class="mt-2 text-body-m text-text-secondary">Entra con tu cuenta de administración.</p></header>
    <div v-if="error" role="alert" class="flex items-start gap-3 rounded-md bg-danger-container px-4 py-3 text-body-m text-danger-base"><GIcon name="error" :size="16" class="mt-0.5" /><p>{{ error }}</p></div>
    <div class="grid gap-2"><label for="login-email" class="text-label-l">Correo</label><input id="login-email" v-model="email" type="email" autocomplete="username" required placeholder="nombre@empresa.com" :aria-invalid="invalidCredentials" class="h-12 rounded-md border px-3 text-body-l outline-none placeholder:text-text-secondary focus:shadow-glow-primary" :class="invalidCredentials ? 'border-danger-base' : 'border-border-outline'" /></div>
    <div class="grid gap-2"><label for="login-password" class="text-label-l">Contraseña</label><div class="relative"><input id="login-password" v-model="password" type="password" autocomplete="current-password" required placeholder="Tu contraseña" :aria-invalid="invalidCredentials" class="h-12 w-full rounded-md border px-3 text-body-l outline-none placeholder:text-text-secondary focus:shadow-glow-primary" :class="invalidCredentials ? 'border-danger-base' : 'border-border-outline'" /></div></div>
    <GButton type="submit" :loading="loading">Ingresar</GButton>
   </form>
  </section>
 </main>
</template>
