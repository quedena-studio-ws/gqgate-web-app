<script setup lang="ts">
import { useId } from 'vue'
defineOptions({ inheritAttrs: false })
defineProps<{ label: string; helper?: string; error?: string; mono?: boolean; type?: string; disabled?: boolean; placeholder?: string }>()
const model = defineModel<string>({ default: '' })
const id = useId()
</script>
<template><div class="grid gap-2"><label :for="id" class="text-label-l">{{ label }}</label><input :id="id" v-model="model" v-bind="$attrs" :type="type ?? 'text'" :disabled="disabled" :placeholder="placeholder" :aria-invalid="!!error" :aria-describedby="error || helper ? id + '-hint' : undefined" class="h-[46px] w-full rounded-md border bg-surface-card px-3 outline-none placeholder:text-text-muted focus:shadow-glow-primary disabled:bg-surface-container disabled:opacity-60" :class="[error ? 'border-danger-base' : 'border-border-outline', mono ? 'text-mono-m' : 'text-body-l']" /><p v-if="error || helper" :id="id + '-hint'" :role="error ? 'alert' : undefined" class="text-body-m" :class="error ? 'text-danger-base' : 'text-text-secondary'">{{ error || helper }}</p></div></template>
