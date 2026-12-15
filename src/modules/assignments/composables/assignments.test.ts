import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { assignmentsService as service } from '../services/assignmentsService'
import { useDirectory } from './useDirectory'
import { useUserAssignments } from './useUserAssignments'
import { useAccessChange } from './useAccessChange'
import type { AccessChangeResource, ApplicationResource, RemoteRole } from '../types/Assignment'
vi.mock('../services/assignmentsService')
const show = vi.fn()
vi.mock('@/shared/composables/useToast', () => ({ useToast: () => ({ show }) }))
const app: ApplicationResource = { id: 'app', name: 'Portal Nómina', code: 'app_nomina_prod', baseUrl: 'https://example.test', connectorType: 'STANDARD', readTimeout: 'PT5S', writeTimeout: 'PT5S', status: 'ENABLED', verified: true, lastCheck: null }
const role: RemoteRole = { id: 'operator', name: 'Operador', description: 'Description', permissions: [] }
const change: AccessChangeResource = { id: 'op', applicationId: 'app', userId: 'u', roleId: 'operator', action: 'ASSIGN', actorId: 'actor', status: 'CONFIRMED', reason: null, createdAt: '2026-12-02T10:00:00Z', updatedAt: '2026-12-02T10:01:00Z', verification: null, observedAt: null, unresolved: false, confirmed: true, note: null }
beforeEach(() => {
  vi.resetAllMocks()
  setActivePinia(createPinia())
  vi.mocked(service.getApplication).mockResolvedValue(app)
  vi.mocked(service.listRoles).mockResolvedValue([role])
  vi.mocked(service.listUserRoles).mockResolvedValue([])
  vi.mocked(service.listUsers).mockResolvedValue({ content: [{ id: 'u', displayName: 'Lucía', email: 'l@example.test' }], page: 0, size: 8, totalElements: 1, totalPages: 1 })
})
describe('directory', () => {
  it('debounces query input and resets pagination before requesting results', async () => {
    vi.useFakeTimers()
    const scope = effectScope(); const vm = scope.run(() => useDirectory(() => 'app', ref('users')))!
    await vm.load(); vm.setPage(1); await Promise.resolve()
    vm.query.value = 'Luc'; await nextTick(); await vi.advanceTimersByTimeAsync(200)
    vm.query.value = 'Lucía'; await nextTick(); await vi.advanceTimersByTimeAsync(299)
    expect(service.listUsers).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(1)
    expect(service.listUsers).toHaveBeenLastCalledWith('app', 'Lucía', 0, 8)
    expect(vm.page.value).toBe(0); scope.stop(); vi.useRealTimers()
  })
  it('lists users without a display name using their email or id', async () => {
    vi.mocked(service.listUsers).mockResolvedValueOnce({ content: [{ id: 'u1', displayName: null, email: 'ana@e2e.local' }, { id: 'u2', displayName: null, email: null }], page: 0, size: 8, totalElements: 2, totalPages: 1 })
    const scope = effectScope(); const vm = scope.run(() => useDirectory(() => 'app', ref('users')))!
    await vm.load()
    expect(vm.users.value.map(user => [user.displayName, user.initials])).toEqual([['ana@e2e.local', 'A'], ['u2', 'U']])
    scope.stop()
  })
  it('keeps the independently loaded application header on an initial directory failure', async () => {
    vi.mocked(service.listUsers).mockRejectedValueOnce({ status: 504, detail: 'Timed out' })
    const scope = effectScope(); const vm = scope.run(() => useDirectory(() => 'app', ref('users')))!
    await vm.load(); expect(vm.application.value?.name).toBe('Portal Nómina'); expect(vm.status.value).toBe('Sin respuesta'); expect(vm.data.value).toBeNull(); scope.stop()
  })
  it.each([502, 504])('clears old data on %i and recovers on retry', async status => {
    const scope = effectScope(); const vm = scope.run(() => useDirectory(() => 'app', ref('users')))!
    await vm.load()
    expect(vm.data.value?.content).toHaveLength(1)
    vi.mocked(service.listUsers).mockRejectedValueOnce({ status, detail: 'remote unavailable' })
    await vm.load()
    expect(vm.data.value).toBeNull(); expect(vm.error.value?.status).toBe(status); expect(vm.status.value).toBe('Sin respuesta')
    await vm.load(); expect(vm.error.value).toBeNull(); expect(vm.data.value?.content).toHaveLength(1)
    scope.stop()
  })
  it('ignores a late response from an older query', async () => {
    const scope = effectScope(); const vm = scope.run(() => useDirectory(() => 'app', ref('users')))!
    let resolve!: (value: Awaited<ReturnType<typeof service.listUsers>>) => void
    vi.mocked(service.listUsers).mockReturnValueOnce(new Promise(r => { resolve = r }))
    const old = vm.load(); await vm.load()
    resolve({ content: [], page: 0, size: 8, totalElements: 0, totalPages: 0 }); await old
    expect(vm.data.value?.content).toHaveLength(1); scope.stop()
  })
})
describe('assignment intent', () => {
  it('does not present an unreadable post-confirmation role list as empty', async () => {
    const scope = effectScope(); const vm = scope.run(() => useUserAssignments(() => 'app', () => 'u'))!
    await vm.load(); vm.selectedRole.value = 'operator'; vm.prepare('ASSIGN')
    vi.mocked(service.createChange).mockResolvedValue({ change, replayed: false })
    vi.mocked(service.listUserRoles).mockRejectedValueOnce({ status: 504, detail: 'Timed out' })
    await vm.submit()
    expect(vm.latest.value?.status).toBe('CONFIRMED'); expect(vm.rolesUnavailable.value).toBe(true)
    expect(vm.error.value?.status).toBe(504); expect(service.createChange).toHaveBeenCalledOnce(); scope.stop()
  })
  it('requires confirmation, keeps retry key, refreshes roles only on confirmation', async () => {
    const scope = effectScope(); const vm = scope.run(() => useUserAssignments(() => 'app', () => 'u'))!
    await vm.load(); vm.selectedRole.value = 'operator'; vm.prepare('ASSIGN')
    expect(service.createChange).not.toHaveBeenCalled()
    vi.mocked(service.createChange).mockRejectedValueOnce({ status: 0, detail: 'network' }).mockResolvedValueOnce({ change, replayed: false })
    await vm.submit(); expect(vm.currentRoles.value).toEqual([])
    const key = vi.mocked(service.createChange).mock.calls[0]![1]
    await vm.submit(); expect(vi.mocked(service.createChange).mock.calls[1]![1]).toBe(key)
    expect(show).toHaveBeenCalledWith('Rol asignado', 'success', expect.any(String))
    expect(service.listUserRoles).toHaveBeenCalledTimes(2)
    vm.selectedRole.value = 'operator'; vm.prepare('ASSIGN'); await vm.submit()
    expect(vi.mocked(service.createChange).mock.calls[2]![1]).not.toBe(key); scope.stop()
  })
  it.each(['UNCERTAIN', 'PREPARED', 'REJECTED'] as const)('does not claim success or mutate roles for %s', async status => {
    const scope = effectScope(); const vm = scope.run(() => useUserAssignments(() => 'app', () => 'u'))!
    await vm.load(); vm.selectedRole.value = 'operator'; vm.prepare('ASSIGN')
    vi.mocked(service.createChange).mockResolvedValue({ change: { ...change, status, confirmed: false, reason: 'Denied' }, replayed: false })
    await vm.submit(); expect(vm.latest.value?.status).toBe(status); expect(vm.currentRoles.value).toEqual([])
    expect(service.listUserRoles).toHaveBeenCalledTimes(1); expect(show).not.toHaveBeenCalled(); scope.stop()
  })
  it.each([409, 422])('keeps current roles unchanged on %i', async status => {
    const scope = effectScope(); const vm = scope.run(() => useUserAssignments(() => 'app', () => 'u'))!
    await vm.load(); vm.selectedRole.value = 'operator'; vm.prepare('ASSIGN')
    vi.mocked(service.createChange).mockRejectedValue({ status, detail: 'Cannot replace role' })
    await vm.submit(); expect(vm.error.value?.status).toBe(status); expect(vm.currentRoles.value).toEqual([])
    expect(show).not.toHaveBeenCalled(); expect(service.listUserRoles).toHaveBeenCalledTimes(1); scope.stop()
  })
  it('removes only the requested role after confirmation and prevents duplicate in-flight sends', async () => {
    vi.mocked(service.listUserRoles).mockResolvedValueOnce([role]).mockResolvedValueOnce([])
    const scope = effectScope(); const vm = scope.run(() => useUserAssignments(() => 'app', () => 'u'))!
    await vm.load(); vm.prepare('REMOVE', role.id)
    let resolve!: (value: Awaited<ReturnType<typeof service.createChange>>) => void
    vi.mocked(service.createChange).mockReturnValue(new Promise(r => { resolve = r }))
    const pending = vm.submit(); await vm.submit()
    expect(service.createChange).toHaveBeenCalledOnce(); expect(vm.currentRoles.value).toEqual([role])
    resolve({ change: { ...change, action: 'REMOVE' }, replayed: false }); await pending
    expect(service.createChange).toHaveBeenCalledWith({ applicationId: 'app', userId: 'u', roleId: 'operator', action: 'REMOVE' }, expect.any(String))
    expect(vm.currentRoles.value).toEqual([]); expect(show).toHaveBeenCalledWith('Rol retirado', 'success', expect.any(String)); scope.stop()
  })
  it('replayed requests show the existing operation without a success toast', async () => {
    const scope = effectScope(); const vm = scope.run(() => useUserAssignments(() => 'app', () => 'u'))!
    await vm.load(); vm.selectedRole.value = 'operator'; vm.prepare('ASSIGN')
    vi.mocked(service.createChange).mockResolvedValue({ change, replayed: true }); await vm.submit()
    expect(vm.latest.value?.id).toBe('op'); expect(vm.replayed.value).toBe(true); expect(show).not.toHaveBeenCalled(); scope.stop()
  })
})
describe('reconciliation', () => {
  it('does not reconcile a confirmed operation', async () => {
    vi.mocked(service.getChange).mockResolvedValue(change)
    const vm = useAccessChange(() => 'op'); await vm.load(); await vm.reconcile()
    expect(service.reconcile).not.toHaveBeenCalled(); expect(vm.data.value?.status).toBe('CONFIRMED')
  })
  it('does not apply a previous operation response after changing routes', async () => {
    const id = ref('op')
    vi.mocked(service.getChange).mockImplementation(async id => ({ ...change, id, status: 'UNCERTAIN', confirmed: false }))
    let resolve!: (value: AccessChangeResource) => void
    vi.mocked(service.reconcile).mockReturnValue(new Promise(r => { resolve = r }))
    const scope = effectScope(); const vm = scope.run(() => useAccessChange(() => id.value))!
    await vm.load(); const pending = vm.reconcile(); id.value = 'another'; await nextTick(); await new Promise(r => setTimeout(r, 0))
    resolve({ ...change, verification: 'VERIFIED_DESIRED' }); await pending
    expect(vm.data.value?.id).toBe('another'); expect(vm.verifying.value).toBe(false); expect(show).not.toHaveBeenCalled(); scope.stop()
  })
  it.each(['VERIFIED_DESIRED', 'DIFFERENT', 'UNVERIFIABLE'] as const)('preserves original status after %s without resending', async verification => {
    vi.mocked(service.getChange).mockResolvedValue({ ...change, status: 'UNCERTAIN', confirmed: false })
    vi.mocked(service.reconcile).mockResolvedValue({ ...change, status: 'UNCERTAIN', confirmed: false, verification })
    const vm = useAccessChange(() => 'op'); await vm.load(); await vm.reconcile()
    expect(vm.data.value?.status).toBe('UNCERTAIN'); expect(vm.data.value?.verification).toBe(verification)
    expect(service.reconcile).toHaveBeenCalledExactlyOnceWith('op'); expect(service.createChange).not.toHaveBeenCalled()
    expect(show).toHaveBeenCalledTimes(verification === 'UNVERIFIABLE' ? 0 : 1)
  })
})
