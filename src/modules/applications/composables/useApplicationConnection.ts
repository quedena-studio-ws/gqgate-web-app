import { computed, getCurrentScope, onScopeDispose, ref } from 'vue'
import { toApiError, type ApiError } from '@/shared/http/httpClient'
import { applicationsService } from '../services/applicationsService'
import type { ApplicationResource, GeneratedToken } from '../types/Application'
import { applicationStatus, lastCheckText } from './applicationPresentation'

export function useApplicationConnection() {
  const data = ref<ApplicationResource | null>(null)
  const loading = ref(false)
  const error = ref<ApiError | null>(null)
  const checkVisible = ref(false)
  const generatedToken = ref<GeneratedToken | null>(null)
  const generating = ref(false)
  const hashOpen = ref(false)
  const copied = ref(false)
  const copyFallback = ref(false)
  const regenerateOpen = ref(false)
  const confirmationCode = ref('')
  const connected = computed(() => data.value?.lastCheck?.status === 'SATISFACTORY' && !!data.value?.verified)
  const canRegenerate = computed(() => regenerateOpen.value && (!connected.value || confirmationCode.value === data.value?.code))
  const generatedAtText = computed(() => {
    const timestamp = generatedToken.value?.generatedAt ?? data.value?.tokenGeneratedAt
    if (!timestamp) return ''
    const date = new Date(timestamp)
    const day = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)
    const time = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date)
    return `Generado el ${day} a las ${time}. GQ Gate lo guarda cifrado y no lo muestra.`
  })
  const hashInstructions = computed(() => `Crea en ${data.value?.name} la variable de entorno ${generatedToken.value?.environmentVariable} y pega este hash como valor. Luego reinicia la aplicación y usa Comprobar y habilitar.`)
  const disableOpen = ref(false)
  const status = computed(() => {
    if (!data.value) return { label: '', tone: 'neutral' as const }
    if (!data.value.tokenConfigured) return { label: 'Token pendiente', tone: 'warning' as const }
    if (!data.value.lastCheck) return { label: 'Token generado', tone: 'info' as const }
    return applicationStatus(data.value)
  })
  const lastCheck = computed(() => data.value ? lastCheckText(data.value) : '')
  const fullLastCheck = computed(() => data.value ? lastCheckText(data.value, true) : '')
  const checkedAt = computed(() => data.value ? lastCheckText(data.value, true, true) : '')
  const checkReason = computed(() => {
    const reason = data.value?.lastCheck?.reason ?? error.value?.detail ?? ''
    const reasons: Record<string, string> = {
      'Connection check failed: UNAUTHORIZED': 'la aplicación rechazó el token.',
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
    clearToken()
    closeRegenerate()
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
    if (loading.value || !data.value?.tokenConfigured) return false
    const current = generation
    const result = await mutate(app => applicationsService.check(app.id), true)
    if (current !== generation) return false
    checkVisible.value = true
    return result && !!checkSucceeded.value
  }
  async function enable() {
    if (loading.value || !data.value?.tokenConfigured) return false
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
  function clearToken() {
    generatedToken.value = null
    hashOpen.value = false
    copied.value = false
    copyFallback.value = false
    generating.value = false
  }
  function clearSensitive() {
    ++generation
    clearToken()
    closeRegenerate()
  }
  if (getCurrentScope()) onScopeDispose(clearSensitive)
  function openRegenerate() {
    if (loading.value || !data.value?.tokenConfigured) return
    error.value = null
    confirmationCode.value = ''
    regenerateOpen.value = true
  }
  function closeRegenerate() {
    regenerateOpen.value = false
    confirmationCode.value = ''
  }
  async function generateToken() {
    if (loading.value || !data.value || (data.value.tokenConfigured && !canRegenerate.value)) return false
    const current = generation
    // Once replacement starts, never offer a hash for the now-invalid old token.
    clearToken()
    generating.value = true
    const result = await mutate(async app => {
      const response = await applicationsService.generateToken(app.id)
      if (current === generation) {
        generatedToken.value = response
        hashOpen.value = true
        checkVisible.value = false
        closeRegenerate()
      }
      return response.application
    })
    if (current === generation) generating.value = false
    return result
  }
  async function copyHash() {
    const token = generatedToken.value
    if (!token) return false
    copied.value = false
    copyFallback.value = false
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(token.tokenSha256)
      if (generatedToken.value !== token) return false
      copied.value = true
      return true
    } catch {
      if (generatedToken.value === token) copyFallback.value = true
      return false
    }
  }
  return { data, loading, error, status, lastCheck, fullLastCheck, checkedAt, checkReason, disabled, checkSucceeded, checkVisible, disableOpen, load, check, enable, disable, generatedToken, generating, hashOpen, copied, copyFallback, regenerateOpen, confirmationCode, connected, canRegenerate, generatedAtText, hashInstructions, openRegenerate, closeRegenerate, generateToken, copyHash, clearSensitive }
}
