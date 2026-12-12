<script setup lang="ts">
import { useId } from 'vue'
defineOptions({ inheritAttrs: false })
defineProps<{ label: string; options: readonly { value: string; label: string; disabled?: boolean }[]; error?: string; disabled?: boolean; placeholder?: string }>()
const model = defineModel<string>({ default: '' })
const id = useId()
</script>
<template><div class="grid gap-2"><label :for="id" class="text-label-l">{{ label }}</label><select :id="id" v-model="model" v-bind="$attrs" :disabled="disabled" :aria-invalid="!!error" :aria-describedby="error ? id + '-error' : undefined" class="h-[46px] w-full rounded-md border bg-surface-card px-3 text-body-l outline-none focus:shadow-glow-primary disabled:opacity-60" :class="error ? 'border-danger-base' : 'border-border-outline'"><option v-if="placeholder" value="" disabled>{{ placeholder }}</option><option v-for="option in options" :key="option.value" :value="option.value" :disabled="option.disabled">{{ option.label }}</option></select><p v-if="error" :id="id + '-error'" role="alert" class="text-label-m text-danger-base">{{ error }}</p></div></template>
