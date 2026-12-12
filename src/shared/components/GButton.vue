<script setup lang="ts">
import GIcon from './GIcon.vue'
withDefaults(defineProps<{
 variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost'
 size?: 'md' | 'sm'
 icon?: string
 loading?: boolean
 disabled?: boolean
 type?: 'button' | 'submit' | 'reset'
}>(), { variant: 'primary', size: 'md', type: 'button', icon: undefined, loading: false, disabled: false })
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const variants = {
 primary: 'bg-primary-base text-text-on-primary hover:bg-primary-bright',
 secondary: 'border border-border-outline bg-surface-card text-text-primary hover:bg-surface-container',
 ghost: 'text-text-secondary hover:bg-surface-container',
 danger: 'bg-danger-base text-text-on-primary hover:bg-danger-on-container',
 'danger-ghost': 'text-danger-base hover:bg-danger-container',
}
</script>
<template><button :type="type" :disabled="disabled || loading" :aria-busy="loading || undefined" class="inline-flex items-center justify-center gap-2 rounded-md text-label-l transition-colors focus-visible:outline-none focus-visible:shadow-glow-primary disabled:cursor-not-allowed disabled:opacity-50" :class="[variants[variant], size === 'sm' ? 'min-h-8 px-3 py-1.5' : 'min-h-[42px] px-4 py-3']" @click="emit('click', $event)"><GIcon v-if="loading || icon" :name="loading ? 'progress_activity' : icon!" :size="16" :class="{ 'animate-spin': loading }" /><slot /></button></template>
