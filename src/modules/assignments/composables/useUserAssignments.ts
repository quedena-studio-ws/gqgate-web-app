import { computed, onScopeDispose, ref, watch } from 'vue'
import { toApiError, type ApiError } from '@/shared/http/httpClient'
import { useToast } from '@/shared/composables/useToast'
import { assignmentsService as service } from '../services/assignmentsService'
import type { AccessChangeResource, Action, ApplicationResource, CreateAccessChangeResource, RemoteRole, RemoteUser } from '../types/Assignment'
export function useUserAssignments(applicationId: () => string, userId: () => string, emailHint: () => string | undefined = () => undefined) {
  const application = ref<ApplicationResource | null>(null)
  const data = ref<RemoteUser | null>(null)
  const currentRoles = ref<RemoteRole[]>([])
  const rolesUnavailable = ref(false)
  const catalog = ref<RemoteRole[]>([])
  const selectedRole = ref('')
  const loading = ref(false)
  const sending = ref(false)
  const error = ref<ApiError | null>(null)
  const latest = ref<AccessChangeResource | null>(null)
  const replayed = ref(false)
  const modal = ref(false)
  const selector = ref(false)
  const intent = ref<{ payload: CreateAccessChangeResource; key: string } | null>(null)
  const toast = useToast()
  let generation = 0
  const availableRoles = computed(() => catalog.value.filter(role => !currentRoles.value.some(current => current.id === role.id)))
  const singleRole = computed(() => application.value?.lastCheck?.roleCardinality === 'SINGLE')
  const modalTitle = computed(() => intent.value?.payload.action === 'REMOVE' ? '¿Retirar este rol?' : `Asignar ${intent.value?.payload.roleId ?? ''}`)
  async function load() {
    const current = ++generation
    loading.value = true; error.value = null; data.value = null; currentRoles.value = []; rolesUnavailable.value = false; catalog.value = []; latest.value = null; intent.value = null; selectedRole.value = ''; modal.value = false
    try {
      const [app, user, roles, available] = await Promise.all([service.getApplication(applicationId()), service.findUser(applicationId(), userId(), emailHint()), service.listUserRoles(applicationId(), userId()), service.listRoles(applicationId())])
      if (current !== generation) return
      application.value = app; data.value = user; currentRoles.value = roles; catalog.value = available
    } catch (cause) { if (current === generation) error.value = toApiError(cause) }
    finally { if (current === generation) loading.value = false }
  }
  async function refreshRoles() {
    const current = generation
    currentRoles.value = []; rolesUnavailable.value = true
    try {
      const roles = await service.listUserRoles(applicationId(), userId())
      if (current === generation) { currentRoles.value = roles; rolesUnavailable.value = false; error.value = null }
    } catch (cause) { if (current === generation) error.value = toApiError(cause) }
  }
  function prepare(action: Action, roleId = selectedRole.value) {
    if (sending.value || !roleId) return
    intent.value = { payload: { applicationId: applicationId(), userId: userId(), roleId, action }, key: crypto.randomUUID() }
    error.value = null; replayed.value = false; modal.value = true
  }
  function close() { if (!sending.value) modal.value = false }
  function dismissResult() {
    if (sending.value) return
    latest.value = null; error.value = null; intent.value = null; replayed.value = false
  }
  async function submit() {
    if (!intent.value || sending.value) return
    const current = generation
    const { payload, key } = intent.value
    sending.value = true; error.value = null
    try {
      const result = await service.createChange(payload, key)
      if (current !== generation) return
      latest.value = result.change; replayed.value = result.replayed; modal.value = false
      if (result.change.status === 'CONFIRMED') {
        if (!result.replayed) toast.show(payload.action === 'ASSIGN' ? 'Rol asignado' : 'Rol retirado', 'success', `${application.value?.name} confirmó ${payload.action === 'ASSIGN' ? payload.roleId + ' para el usuario.' : 'la retirada de ' + payload.roleId + '.'}`)
        await refreshRoles()
        if (current === generation) selectedRole.value = ''
      }
    } catch (cause) { if (current === generation) { error.value = toApiError(cause); modal.value = false } }
    finally { if (current === generation) sending.value = false }
  }
  watch([applicationId, userId], () => { sending.value = false; void load() })
  onScopeDispose(() => { generation++ })
  return { application, data, currentRoles, rolesUnavailable, catalog, selectedRole, availableRoles, singleRole, loading, sending, error, latest, replayed, modal, selector, intent, modalTitle, load, refreshRoles, prepare, close, dismissResult, submit }
}
