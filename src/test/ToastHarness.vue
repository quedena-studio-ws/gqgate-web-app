<script setup lang="ts">
import GToast from '@/shared/components/GToast.vue'
import { useToast } from '@/shared/composables/useToast'
const toast = useToast()
</script>
<template>
  <button type="button" @click="toast.show('Perfil actualizado', 'success')">Notify</button>
  <GToast />
</template>
