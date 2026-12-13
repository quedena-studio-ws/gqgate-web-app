import { beforeEach, expect, it, vi } from 'vitest'
import { effectScope, reactive, nextTick } from 'vue'
import { useAudit } from './useAudit'
import { auditService } from '../services/auditService'
import { actionOptions, type AuditEventResource, type Page } from '../types/AuditEvent'
const route = reactive({ query: {} as Record<string, string> })
const push = vi.fn(async ({ query }: { query: Record<string, string> }) => { route.query = query })
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => ({ push }) }))
vi.mock('../services/auditService', () => ({ auditService: { list: vi.fn(), listApplications: vi.fn() } }))
beforeEach(() => {
  vi.clearAllMocks()
  route.query = { actorId: 'elena', page: '2', size: '8', result: 'CONFIRMED' }
  vi.mocked(auditService.list).mockResolvedValue({ content: [], page: 2, size: 8, totalElements: 18, totalPages: 3 })
  vi.mocked(auditService.listApplications).mockResolvedValue([])
})
it('hydrates from the URL, resets paging on filter change, preserves unrelated query, and follows back navigation', async () => {
  route.query.extra = 'keep'
  const scope = effectScope()
  const vm = scope.run(() => useAudit())!
  await vm.load()
  expect(auditService.list).toHaveBeenLastCalledWith(expect.objectContaining({ actorId: 'elena', page: 2, result: 'CONFIRMED' }))
  await vm.applyFilter('actorId', 'ruben')
  expect(route.query).toMatchObject({ actorId: 'ruben', page: '0', extra: 'keep' })
  route.query = { actorId: 'elena', page: '1' }
  await nextTick()
  expect(vm.filters.value.actorId).toBe('elena')
  expect(vm.page.value).toBe(1)
  await vm.clearFilters()
  expect(vm.filters.value.actorId).toBe('')
  expect(vm.page.value).toBe(0)
  scope.stop()
})
it('canonicalizes the initial seven-day range without losing a shared page or other filters', async () => {
  route.query = { actorId: 'elena', page: '2' }
  const scope = effectScope()
  const vm = scope.run(() => useAudit())!
  await vm.initialize()
  expect(route.query.from).toMatch(/^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/)
  expect(route.query.to).toMatch(/^\d{4}-\d{2}-\d{2}T23:59:59\.999Z$/)
  expect(route.query.actorId).toBe('elena')
  expect(vm.page.value).toBe(2)
  expect(vm.dateLabel.value).toBe('Últimos 7 días')
  scope.stop()
})
it('maps backend strings and identifiers, linking only assignment correlations', async () => {
  const base: AuditEventResource = { id: '1', eventId: 'event', occurredAt: '2026-12-02T11:55:00Z', actorId: 'actor-id', sourceContext: 'assignments', action: 'REMOVE_RESULT', result: 'UNCERTAIN', applicationId: null, remoteUserId: 'usr_9481a', remoteRoleId: 'revisor_nomina', correlationId: 'change-id', detail: null }
  vi.mocked(auditService.list).mockResolvedValue({ content: [base, { ...base, id: '2', sourceContext: 'applications', action: 'APPLICATION_CONNECTION_CHECKED', result: 'SATISFACTORY' }, { ...base, id: '3', sourceContext: 'future', action: 'FUTURE_ACTION', result: 'FUTURE_RESULT' }], page: 0, size: 8, totalElements: 3, totalPages: 1 })
  const scope = effectScope()
  const vm = scope.run(() => useAudit())!
  await vm.load()
  expect(vm.rows.value[0]).toMatchObject({ title: 'Retirar revisor_nomina a usr_9481a', subtitle: 'actor-id, usr_9481a', result: 'Por confirmar', tone: 'warning', changeId: 'change-id', time: '02/12/2026 11:55' })
  expect(vm.rows.value[1]).toMatchObject({ title: 'Comprobar conexión', result: 'Correcta', tone: 'success', changeId: null })
  expect(vm.rows.value[2]).toMatchObject({ title: 'FUTURE_ACTION', result: 'FUTURE_RESULT', tone: 'neutral', changeId: null })
  scope.stop()
})
it.each([
  ['APPLICATION_TOKEN_GENERATED', 'Token generado'],
  ['APPLICATION_TOKEN_REGENERATED', 'Token regenerado'],
  ['APPLICATION_CREDENTIAL_REPLACED', 'Reemplazar credencial'],
])('labels token and historical audit action %s', async (action, label) => {
  const event: AuditEventResource = { id: '1', eventId: 'event', occurredAt: '2026-12-02T11:55:00Z', actorId: 'actor', sourceContext: 'applications', action, result: 'REGISTERED', applicationId: 'app', remoteUserId: null, remoteRoleId: null, correlationId: 'correlation', detail: null }
  vi.mocked(auditService.list).mockResolvedValue({ content: [event], page: 0, size: 8, totalElements: 1, totalPages: 1 })
  const scope = effectScope()
  try {
    const vm = scope.run(() => useAudit())!
    await vm.load()
    expect(vm.rows.value[0]).toMatchObject({ title: label, changeId: null, subtitle: 'actor, app' })
    if (action === 'APPLICATION_CREDENTIAL_REPLACED') expect(actionOptions.some(option => option.value === action)).toBe(false)
    else expect(actionOptions).toContainEqual({ value: action, label })
  } finally { scope.stop() }
})
it('ignores an obsolete response after navigation', async () => {
  let resolveOld!: (page: Page<AuditEventResource>) => void
  vi.mocked(auditService.list).mockReturnValueOnce(new Promise(resolve => { resolveOld = resolve }))
  const scope = effectScope()
  const vm = scope.run(() => useAudit())!
  const old = vm.load()
  expect(vm.loading.value).toBe(true)
  await vm.load()
  resolveOld({ content: [], page: 0, size: 8, totalElements: 999, totalPages: 125 })
  await old
  expect(vm.totalElements.value).toBe(18)
  expect(vm.loading.value).toBe(false)
  scope.stop()
})
it('exposes API errors and leaves no stale rows after a rejected request', async () => {
  const scope = effectScope()
  const vm = scope.run(() => useAudit())!
  vi.mocked(auditService.list).mockRejectedValue({ status: 400, title: 'Bad Request', detail: 'Invalid range' })
  await vm.load()
  expect(vm.loading.value).toBe(false)
  expect(vm.error.value).toBe('Invalid range')
  expect(vm.rows.value).toEqual([])
  scope.stop()
})
