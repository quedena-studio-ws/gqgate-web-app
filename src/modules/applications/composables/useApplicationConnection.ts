import { computed, ref } from 'vue'
import { toApiError, type ApiError } from '@/shared/http/httpClient'
import { applicationsService } from '../services/applicationsService'
import type { ApplicationResource } from '../types/Application'
import { applicationStatus, lastCheckText } from './applicationPresentation'

export function useApplicationConnection() {
  const data = ref<ApplicationResource | null>(null)
  const loading = ref(false)
  const error = ref<ApiError | null>(null)
  const checkVisible = ref(false)
  const credentialOpen = ref(false)
  const credential = ref('')
  const credentialRejected = ref(false)
  const credentialError = ref<string | null>(null)
  const disableOpen = ref(false)
  const status = computed(() => data.value ? applicationStatus(data.value) : { label: '', tone: 'neutral' as const })
  const lastCheck = computed(() => data.value ? lastCheckText(data.value) : '')
  const fullLastCheck = computed(() => data.value ? lastCheckText(data.value, true) : '')
  const checkedAt = computed(() => data.value ? lastCheckText(data.value, true, true) : '')
  const checkReason = computed(() => {
    const reason = data.value?.lastCheck?.reason ?? error.value?.detail ?? ''
    const reasons: Record<string, string> = {
      'Connection check failed: UNAUTHORIZED': 'la aplicación rechazó la credencial.',
      'Connection check failed: TIMEOUT': 'la aplicación no respondió a tiempo.',
      'Connection check failed: UNAVAILABLE': 'la aplicación no está disponible.',
      'Connection check failed: INCOMPATIBLE': 'la aplicación no admite el contrato de conexión.',
      'Connection check failed: NOT_FOUND': 'no se encontró el servicio administrativo.',
      'Administrative destination is not allowed': 'el destino no está permitido.',
    }
    return reasons[reason] ?? reason
  })
  const disabled = computed(() => data.value?.status === 'DISABLED')
  const checkSucceeded = computed(() => !error.value && !!data.value?.verified && data.value.lastCheck?.status === 'SATISFACTORY')
  let generation = 0
  async function load(id: string) {
    const current = ++generation
    loading.value = true
    data.value = null
    error.value = null
    checkVisible.value = false
    closeCredential()
    disableOpen.value = false
    try {
      const result = await applicationsService.get(id)
      if (current === generation) data.value = result
    } catch (cause) { if (current === generation) error.value = toApiError(cause) }
    finally { if (current === generation) loading.value = false }
  }
  async function mutate(action: (app: ApplicationResource) => Promise<ApplicationResource>, refreshCheckFailure = false) {
    if (loading.value || !data.value) return false
    loading.value = true
    error.value = null
    const current = generation
    const app = data.value
    try {
      const result = await action(app)
      if (current !== generation) return false
      data.value = result
      return true
    } catch (cause) {
      if (current !== generation) return false
      error.value = toApiError(cause)
      if (refreshCheckFailure && error.value.status === 422) {
        try {
          const refreshed = await applicationsService.get(app.id)
          if (current === generation) data.value = refreshed
        } catch { /* Preserve the rejected check evidence if the refresh is unavailable. */ }
      }
      return false
    } finally { if (current === generation) loading.value = false }
  }
  async function check() {
    if (loading.value || !data.value) return false
    const current = generation
    const result = await mutate(app => applicationsService.check(app.id), true)
    if (current !== generation) return false
    checkVisible.value = true
    return result && !!checkSucceeded.value
  }
  async function enable() {
    if (loading.value || !data.value) return false
    const current = generation
    const result = await mutate(app => applicationsService.setAdministration(app.id, { enabled: true }), true)
    if (current !== generation) return false
    checkVisible.value = true
    return result && data.value?.status === 'ENABLED'
  }
  async function disable() {
    const result = await mutate(app => applicationsService.setAdministration(app.id, { enabled: false }))
    if (result) disableOpen.value = false
    return result
  }
  function openCredential() {
    error.value = null
    credential.value = ''
    credentialRejected.value = false
    credentialError.value = null
    credentialOpen.value = true
  }
  function closeCredential() {
    credentialOpen.value = false
    credential.value = ''
    credentialRejected.value = false
    credentialError.value = null
  }
  async function replaceCredential() {
    if (loading.value || !data.value) return false
    const current = generation
    if (!credential.value.trim()) {
      credentialError.value = 'Pega la nueva credencial.'
      return false
    }
    const result = await mutate(app => applicationsService.replaceCredential(app.id, { credential: credential.value }))
    if (current !== generation) return false
    if (result) closeCredential()
    else {
      credentialRejected.value = error.value?.status === 422
      credentialError.value = credentialRejected.value ? 'Se conserva la credencial anterior.' : error.value?.detail ?? null
    }
    return result
  }
  return { data, loading, error, status, lastCheck, fullLastCheck, checkedAt, checkReason, disabled, checkSucceeded, checkVisible, credentialOpen, credential, credentialRejected, credentialError, disableOpen, load, check, enable, disable, openCredential, closeCredential, replaceCredential }
}
