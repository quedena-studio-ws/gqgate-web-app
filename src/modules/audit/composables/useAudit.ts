import { computed, ref, watch } from 'vue'
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router'
import { toApiError } from '@/shared/http/httpClient'
import { auditService } from '../services/auditService'
import { actionLabels, resultOptions, type AuditApplicationResource, type AuditEventResource, type AuditFilters, type FilterKey } from '../types/AuditEvent'
const keys: (keyof AuditFilters)[] = ['from', 'to', 'actorId', 'applicationId', 'action', 'result']
function integer(value: string, fallback: number, min: number, max: number) {
  const number = Number(value)
  return /^\d+$/.test(value) && Number.isSafeInteger(number) && number >= min && number <= max ? number : fallback
}
export function useAudit() {
  const route = useRoute()
  const router = useRouter()
  function queryValue(key: string) { const value = route.query[key]; return typeof value === 'string' ? value : '' }
  const filters = computed<AuditFilters>(() => ({ from: queryValue('from'), to: queryValue('to'), actorId: queryValue('actorId'), applicationId: queryValue('applicationId'), action: queryValue('action'), result: queryValue('result') }))
  const page = computed(() => integer(queryValue('page'), 0, 0, 1000000))
  const size = computed(() => integer(queryValue('size'), 8, 1, 100))
  const events = ref<AuditEventResource[]>([])
  const applications = ref<AuditApplicationResource[]>([])
  const actors = ref<string[]>([])
  const totalElements = ref(0)
  const totalPages = ref(0)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const optionsError = ref<string | null>(null)
  let generation = 0
  async function load() {
    const current = ++generation
    loading.value = true
    error.value = null
    try {
      const query = Object.fromEntries(Object.entries(filters.value).filter(([, value]) => value))
      const data = await auditService.list({ ...query, page: page.value, size: size.value })
      if (current !== generation) return
      events.value = data.content
      totalElements.value = data.totalElements
      totalPages.value = data.totalPages
      actors.value = [...new Set([...actors.value, ...data.content.map(event => event.actorId)])]
    } catch (cause) {
      if (current !== generation) return
      events.value = []
      totalElements.value = 0
      totalPages.value = 0
      error.value = toApiError(cause).detail
    } finally { if (current === generation) loading.value = false }
  }
  async function loadOptions() {
    optionsError.value = null
    try { applications.value = await auditService.listApplications() }
    catch (cause) { optionsError.value = toApiError(cause).detail }
  }
  function updateQuery(patch: LocationQueryRaw) { return router.push({ query: { ...route.query, ...patch } }) }
  function applyFilter(key: FilterKey, value: string) { return updateQuery({ [key]: value || undefined, page: '0' }) }
  function applyRange(from: string, to: string) { return updateQuery({ from: from || undefined, to: to || undefined, page: '0' }) }
  function clearFilters() { return updateQuery({ ...Object.fromEntries(keys.map(key => [key, undefined])), page: '0' }) }
  function setPage(value: number) { return updateQuery({ page: String(value) }) }
  watch(() => route.query, () => { void load() })
  const actorOptions = computed(() => [{ value: '', label: 'Todos' }, ...[...new Set([...actors.value, filters.value.actorId].filter(Boolean))].map(value => ({ value, label: value }))])
  const applicationOptions = computed(() => [{ value: '', label: 'Todas' }, ...applications.value.map(app => ({ value: app.id, label: app.name }))])
  const dateLabel = computed(() => {
    const recent = recentRange()
    if (filters.value.from.slice(0, 10) === recent.from.slice(0, 10) && filters.value.to.slice(0, 10) === recent.to.slice(0, 10)) return 'Últimos 7 días'
    return filters.value.from || filters.value.to ? `${formatDate(filters.value.from)} – ${formatDate(filters.value.to)}` : 'Todas las fechas'
  })
  function initialize() {
    if (!filters.value.from && !filters.value.to) return updateQuery(recentRange())
    return load()
  }
  const rows = computed(() => events.value.map(event => {
    const application = applications.value.find(app => app.id === event.applicationId)?.name ?? event.applicationId
    const action = actionLabels[event.action] ?? event.action
    const isChange = event.sourceContext === 'assignments' && /^(ASSIGN|REMOVE)_(INTENT|RESULT|RECONCILIATION)$/.test(event.action)
    const verb = event.action.startsWith('ASSIGN_') ? 'Asignar' : 'Retirar'
    const consoleDetail = event.sourceContext === 'console' && event.detail ? event.detail.replace(/^resource=(\S+) action=(\S+)(?: item=.*)?$/, '$2 en $1') : null
    const title = isChange && event.action.endsWith('_RESULT') ? `${verb} ${event.remoteRoleId ?? ''} a ${event.remoteUserId ?? ''}` : consoleDetail ? `${action}: ${consoleDetail}` : action
    const tone: 'success' | 'warning' | 'danger' | 'neutral' = ['CONFIRMED', 'SATISFACTORY', 'VERIFIED_DESIRED'].includes(event.result) ? 'success' : ['REJECTED', 'FAILED', 'DIFFERENT'].includes(event.result) ? 'danger' : ['UNCERTAIN', 'PREPARED', 'UNVERIFIABLE'].includes(event.result) ? 'warning' : 'neutral'
    return { id: event.id, title, subtitle: [event.actorId, application, event.remoteUserId].filter(Boolean).join(', '), actor: event.actorId, initials: event.actorId.slice(0, 2).toUpperCase(), time: formatTimestamp(event.occurredAt), result: resultOptions.find(option => option.value === event.result)?.label ?? event.result, tone, correlationId: event.correlationId, changeId: isChange ? event.correlationId : null }
  }))
  return { filters, page, size, rows, totalElements, totalPages, loading, error, optionsError, dateLabel, actorOptions, applicationOptions, initialize, load, loadOptions, applyFilter, applyRange, clearFilters, setPage }
}
function recentRange() {
  const end = new Date()
  end.setUTCHours(23, 59, 59, 999)
  const start = new Date(end)
  start.setUTCDate(start.getUTCDate() - 6)
  start.setUTCHours(0, 0, 0, 0)
  return { from: start.toISOString(), to: end.toISOString() }
}
function formatDate(value: string) {
  if (!value) return '…'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)
}
function formatTimestamp(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${formatDate(value)} ${new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date)}`
}
