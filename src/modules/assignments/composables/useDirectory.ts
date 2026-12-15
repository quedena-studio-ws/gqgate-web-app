import { computed, onScopeDispose, ref, watch, type Ref } from 'vue'
import { toApiError, type ApiError } from '@/shared/http/httpClient'
import { assignmentsService as service } from '../services/assignmentsService'
import type { ApplicationResource, Page, RemoteRole, RemoteUser } from '../types/Assignment'
export function useDirectory(applicationId: () => string, tab: Ref<string>) {
  const application = ref<ApplicationResource | null>(null)
  const data = ref<Page<RemoteUser> | null>(null)
  const roles = ref<RemoteRole[]>([])
  const loading = ref(false)
  const error = ref<ApiError | null>(null)
  const query = ref('')
  // The STANDARD contract allows a null displayName (and email); fall back so the list never breaks.
  const users = computed(() => data.value?.content.map(user => {
    const label = user.displayName ?? user.email ?? user.id
    return { ...user, displayName: label, initials: label.split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() ?? '').join('') }
  }) ?? [])
  const range = computed(() => data.value ? `Mostrando ${data.value.page * data.value.size + 1}–${data.value.page * data.value.size + data.value.content.length} de ${data.value.totalElements} usuarios` : '')
  const page = ref(0)
  let generation = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const status = computed(() => error.value && [502, 504].includes(error.value.status) ? 'Sin respuesta' : application.value?.status === 'DISABLED' ? 'Deshabilitada' : application.value?.verified ? 'Conectada' : 'Sin comprobar')
  async function load() {
    const current = ++generation
    loading.value = true; error.value = null; data.value = null; roles.value = []
    try {
      const [app, directory] = await Promise.allSettled([service.getApplication(applicationId()), tab.value === 'roles' ? service.listRoles(applicationId()) : service.listUsers(applicationId(), query.value.trim(), page.value, 8)])
      if (current !== generation) return
      if (app.status === 'rejected') { application.value = null; throw app.reason }
      application.value = app.value
      if (directory.status === 'rejected') throw directory.reason
      if (Array.isArray(directory.value)) roles.value = directory.value
      else data.value = directory.value
    } catch (cause) { if (current === generation) error.value = toApiError(cause) }
    finally { if (current === generation) loading.value = false }
  }
  function setPage(value: number) { page.value = value; void load() }
  watch(query, () => {
    generation++; data.value = null; loading.value = true; clearTimeout(timer)
    timer = setTimeout(() => { page.value = 0; void load() }, 300)
  })
  watch([applicationId, tab], () => { clearTimeout(timer); application.value = null; page.value = 0; query.value = ''; void load() })
  onScopeDispose(() => { generation++; clearTimeout(timer) })
  return { application, data, users, range, roles, loading, error, query, page, status, load, setPage }
}
