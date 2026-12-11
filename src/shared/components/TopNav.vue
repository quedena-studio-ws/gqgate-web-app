<script setup lang="ts">
import { useRoute } from 'vue-router'
import ProfileMenu from './ProfileMenu.vue'
defineProps<{ name: string; initials: string; roleLabel?: string }>()
const emit = defineEmits<{ profile: []; signOut: [] }>()
const route = useRoute()
const links = [{to:'/applications',label:'Aplicaciones',prefixes:['/applications','/access-changes']},{to:'/audit',label:'Auditoría',prefixes:['/audit']}]
const isSection = (prefixes: string[]) => prefixes.some(prefix => route.path === prefix || route.path.startsWith(`${prefix}/`))
</script>
<template><header class="h-[74px] border-b border-border-subtle"><nav aria-label="Navegación principal" class="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-3 px-6"><div class="flex items-center gap-3 sm:gap-8"><RouterLink to="/applications" aria-label="GQ Gate — Aplicaciones" class="flex shrink-0 items-center gap-2 rounded-sm text-[17px] leading-6 tracking-[-0.2px] outline-none focus-visible:shadow-glow-primary"><img src="/brand-mark.svg" width="24" height="24" alt="" /><span><strong class="font-bold">GQ</strong><span class="ml-0.5 font-normal text-text-secondary">Gate</span></span></RouterLink><div class="flex gap-2"><RouterLink v-for="link in links" :key="link.to" v-slot="{ href, navigate }" :to="link.to" custom><a :href="href" :aria-current="isSection(link.prefixes) ? 'page' : undefined" class="rounded-md px-3 py-2 text-label-l outline-none focus-visible:shadow-glow-primary" :class="isSection(link.prefixes) ? 'bg-surface-container text-text-primary' : 'text-text-secondary hover:bg-surface-container'" @click="navigate">{{ link.label }}</a></RouterLink></div></div><ProfileMenu :name="name" :initials="initials" :role-label="roleLabel" @profile="emit('profile')" @sign-out="emit('signOut')" /></nav></header></template>
