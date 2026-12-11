<script setup lang="ts">
import TopNav from './TopNav.vue'
defineProps<{ name: string; initials: string; roleLabel?: string }>()
const emit = defineEmits<{ profile: []; signOut: [] }>()
</script>
<template><div class="min-h-screen"><TopNav :name="name" :initials="initials" :role-label="roleLabel" @profile="emit('profile')" @sign-out="emit('signOut')" /><main class="mx-auto max-w-[1280px] px-6 pt-8 pb-16"><div class="mx-auto max-w-[1232px]"><slot /></div></main></div></template>
