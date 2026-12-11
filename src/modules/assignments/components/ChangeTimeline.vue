<script setup lang="ts">
import type { AccessChangeResource } from '../types/Assignment'
import { useChangePresentation } from '../composables/useChangePresentation'
const props = defineProps<{ change: AccessChangeResource }>()
const { steps } = useChangePresentation(() => props.change, () => '')
</script>
<template><ol aria-label="Seguimiento" class="flex max-w-[560px] pb-2"><li v-for="(step, index) in steps" :key="index" class="min-w-0 flex-1"><div class="mb-2 flex items-center gap-2"><span class="size-2.5 shrink-0 rounded-full" :class="step.color" /><span v-if="index < steps.length - 1" class="h-0.5 flex-1 bg-text-primary" /></div><p class="text-label-l">{{ step.label }}</p><p v-if="step.date" class="mt-2 text-label-m text-text-secondary">{{ step.date }}</p></li></ol></template>
