<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import GPageHeader from '@/shared/components/GPageHeader.vue'
import GDoorCard from '@/shared/components/GDoorCard.vue'
import GButton from '@/shared/components/GButton.vue'
import GNotice from '@/shared/components/GNotice.vue'
import { useApplications } from '../composables/useApplications'
import { cardRowSpans } from '../composables/cardGrid'

const router = useRouter()
const { data, cards, summary, loading, error, load } = useApplications()
const register = () => router.push({ name: 'application-new' })
// Static class names so Tailwind keeps them; the add card is the last span.
const spanClass: Record<number, string> = { 2: 'lg:col-span-2', 3: 'lg:col-span-3', 6: 'lg:col-span-6' }
const compact = computed(() => cards.value.length + 1 > 4)
const spans = computed(() => cardRowSpans(cards.value.length + 1).map(span => [spanClass[span], compact.value ? '!min-h-[176px]' : '']))
onMounted(load)
</script>
<template>
  <GPageHeader title="Aplicaciones" :subtitle="summary" :class="!loading && !error && !data.length ? 'pt-7' : ''">
    <template v-if="data.length" #actions><GButton icon="add" @click="register">Registrar aplicación</GButton></template>
  </GPageHeader>
  <p v-if="loading" role="status" class="text-body-l text-text-secondary">Cargando aplicaciones…</p>
  <GNotice v-else-if="error" tone="danger"><p>{{ error }}</p><GButton class="mt-3" variant="secondary" @click="load">Volver a intentar</GButton></GNotice>
  <template v-else-if="data.length">
    <div class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-6">
      <GDoorCard v-for="(card, index) in cards" :key="card.id" :name="card.name" :code="card.code" :status="card.status.label" :tone="card.status.tone" :meta="card.meta" :class="spans[index]" @select="router.push({ name: 'application-connection', params: { applicationId: card.id } })" />
      <GDoorCard add :class="spans[cards.length]" @select="register" />
    </div>
    <p class="mt-6 max-w-[640px] text-body-m text-text-secondary">La última comprobación indica cuándo se verificó la conexión por última vez. No garantiza que la aplicación esté disponible ahora.</p>
  </template>
  <section v-else class="flex min-h-[480px] flex-col items-center justify-center text-center">
    <p class="mb-4 text-label-s text-text-secondary">Sin aplicaciones</p>
    <h2 class="text-headline-l">Aún no tienes aplicaciones conectadas</h2>
    <p class="mt-4 max-w-[420px] text-body-l text-text-secondary">Registra tu primera aplicación para administrar sus roles desde GQ Gate. No se crean usuarios ni roles en ella.</p>
    <GButton class="mt-10" icon="add" @click="register">Registrar aplicación</GButton>
  </section>
</template>
