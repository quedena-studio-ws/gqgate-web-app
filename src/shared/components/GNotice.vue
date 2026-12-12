<script setup lang="ts">
import GIcon from './GIcon.vue'
withDefaults(defineProps<{ tone?: 'info' | 'warning' | 'danger'; title?: string }>(), { tone: 'info', title: undefined })
const tones = { info: 'bg-info-container text-info-on-container', warning: 'bg-tertiary-container text-tertiary-on-container', danger: 'bg-danger-container text-danger-on-container' }
</script>
<template><div :role="tone === 'danger' ? 'alert' : 'status'" class="flex items-start gap-3 rounded-md p-4 text-body-m" :class="tones[tone]"><GIcon :name="tone === 'info' ? 'info' : 'warning'" /><div class="min-w-0"><p v-if="title" class="mb-1 text-body-m-bold">{{ title }}</p><slot /></div></div></template>
