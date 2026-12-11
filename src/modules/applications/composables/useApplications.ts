import { computed, ref } from 'vue'
import { applicationsService } from '../services/applicationsService'
import type { ApplicationResource } from '../types/Application'
import { applicationStatus, lastCheckText } from './applicationPresentation'

export function useApplications() {
  const data = ref<ApplicationResource[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const cards = computed(() => data.value.map(app => ({
    ...app, status: applicationStatus(app),
    meta: [app.lastCheck ? `Última comprobación ${lastCheckText(app)}` : 'Aún sin comprobar'],
  })))
  const summary = computed(() => {
    if (!data.value.length) return 'Aún no hay aplicaciones registradas.'
    const parts = [`${data.value.length} ${data.value.length === 1 ? 'registrada' : 'registradas'}`]
    for (const [label, singular, plural] of [['Conectada', 'conectada', 'conectadas'], ['Con falla', 'con falla', 'con falla'], ['Deshabilitada', 'deshabilitada', 'deshabilitadas'], ['Sin comprobar', 'sin comprobar', 'sin comprobar']]) {
      const count = cards.value.filter(card => card.status.label === label).length
      if (count) parts.push(`${count} ${count === 1 ? singular : plural}`)
    }
    return parts.join(' · ')
  })
  async function load() {
    if (loading.value) return
    loading.value = true
    error.value = null
    try { data.value = await applicationsService.list() }
    catch { error.value = 'No se pudieron cargar las aplicaciones. Vuelve a intentarlo.' }
    finally { loading.value = false }
  }
  return { data, cards, summary, loading, error, load }
}
