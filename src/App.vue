<script setup lang="ts">
import { useRoute } from 'vue-router'
import AppShell from './shared/components/AppShell.vue'
import GToast from './shared/components/GToast.vue'
import { useAppSession } from './shared/composables/useAppSession'
const route = useRoute()
const { name, initials, roleLabel, profile, signOut } = useAppSession()
</script>
<template><RouterView v-if="route.meta.public" /><AppShell v-else :name="name" :initials="initials" :role-label="roleLabel" @profile="profile" @sign-out="signOut"><RouterView /></AppShell><GToast /></template>
