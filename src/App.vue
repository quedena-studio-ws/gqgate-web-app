<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppShell from './shared/components/AppShell.vue'
import GToast from './shared/components/GToast.vue'
import { useAppSession } from './shared/composables/useAppSession'
const route = useRoute()
const { name, initials, roleLabel, profile, signOut } = useAppSession()
// Before the first navigation resolves the route is the empty start location (no matched record, no meta),
// so rendering then would flash the authenticated shell while the auth guard is still checking the session.
const ready = computed(() => route.matched.length > 0)
</script>
<template><template v-if="ready"><RouterView v-if="route.meta.public" /><AppShell v-else :name="name" :initials="initials" :role-label="roleLabel" @profile="profile" @sign-out="signOut"><RouterView /></AppShell></template><GToast /></template>
