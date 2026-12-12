<script setup lang="ts">
import GIcon from './GIcon.vue'
import { useToast } from '../composables/useToast'
const { toasts, dismiss } = useToast()
const tones = {success:'text-secondary-base', info:'text-info-base', warning:'text-tertiary-base', danger:'text-danger-base'}
</script>
<template><div aria-live="polite" aria-atomic="false" class="fixed right-6 bottom-6 z-[60] grid w-[min(360px,calc(100vw-48px))] gap-3"><div v-for="toast in toasts" :key="toast.id" role="status" class="flex items-start gap-3 rounded-lg bg-surface-inverse p-4 shadow-elevation-floating"><GIcon :name="toast.tone === 'success' ? 'check_circle' : toast.tone === 'info' ? 'info' : 'warning'" :class="tones[toast.tone]" /><div class="flex-1"><p class="text-body-m-bold">{{ toast.message }}</p><p v-if="toast.description" class="mt-1 text-body-m text-text-secondary">{{ toast.description }}</p></div><button type="button" aria-label="Cerrar notificación" class="rounded-sm p-1 text-text-secondary focus-visible:shadow-glow-primary focus-visible:outline-none" @click="dismiss(toast.id)"><GIcon name="close" :size="16" /></button></div></div></template>
