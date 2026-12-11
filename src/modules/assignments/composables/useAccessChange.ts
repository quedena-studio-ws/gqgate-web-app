import { computed, getCurrentScope, onScopeDispose, ref, watch } from 'vue'
import { useSessionStore } from '@/stores/session'
import { toApiError, type ApiError } from '@/shared/http/httpClient'
import { useToast } from '@/shared/composables/useToast'
import { assignmentsService as service } from '../services/assignmentsService'
import type { AccessChangeResource, ApplicationResource, RemoteUser } from '../types/Assignment'
export function useAccessChange(changeId: () => string) {
  const data = ref<AccessChangeResource | null>(null)
  const application = ref<ApplicationResource | null>(null)
  const user = ref<RemoteUser | null>(null)
  const loading = ref(false)
  const verifying = ref(false)
  const error = ref<ApiError | null>(null)
  const toast = useToast()
  const session = useSessionStore()
  const actorLabel = computed(() => {
    const actorId = data.value?.actorId ?? ''
    const profile = session.profile
    return profile && actorId === profile.holderId ? [profile.firstName, profile.lastName].filter(Boolean).join(' ') || actorId : actorId
  })
  let generation = 0
  const status = computed(() => data.value?.verification === 'VERIFIED_DESIRED' ? 'Estado verificado' : data.value?.verification === 'DIFFERENT' ? 'Con diferencia' : data.value?.verification === 'UNVERIFIABLE' ? 'No se pudo verificar' : data.value?.status === 'CONFIRMED' ? 'Confirmada' : data.value?.status === 'REJECTED' ? 'Rechazada' : data.value?.status === 'PREPARED' ? 'Preparada' : 'Por confirmar')
  async function load() {
    const current = ++generation
    loading.value = true; verifying.value = false; error.value = null; data.value = null; application.value = null; user.value = null
    try {
      const change = await service.getChange(changeId())
      if (current !== generation) return
      data.value = change
      const [app, person] = await Promise.all([service.getApplication(change.applicationId), service.findUser(change.applicationId, change.userId)])
      if (current === generation) { application.value = app; user.value = person }
    } catch (cause) { if (current === generation) error.value = toApiError(cause) }
    finally { if (current === generation) loading.value = false }
  }
  async function reconcile() {
    if (!data.value || !['PREPARED', 'UNCERTAIN'].includes(data.value.status) || verifying.value) return
    const current = generation
    const id = data.value.id
    verifying.value = true; error.value = null
    try {
      const result = await service.reconcile(id)
      if (current !== generation) return
      data.value = result
      if (result.verification !== 'UNVERIFIABLE') toast.show('Estado verificado', 'success', `Se consultó ${application.value?.name ?? 'la aplicación'}. No se reenvió la solicitud ${id}.`)
    } catch (cause) { if (current === generation) error.value = toApiError(cause) }
    finally { if (current === generation) verifying.value = false }
  }
  if (getCurrentScope()) {
    watch(changeId, () => { void load() })
    onScopeDispose(() => { generation++ })
  }
  return { data, application, user, actorLabel, loading, verifying, error, status, load, reconcile }
}
