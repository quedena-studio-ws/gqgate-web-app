import { beforeEach, describe, expect, it, vi } from 'vitest'
import { httpClient } from '@/shared/http/httpClient'
import { assignmentsService } from './assignmentsService'
vi.mock('@/shared/http/httpClient', async importOriginal => ({ ...await importOriginal<typeof import('@/shared/http/httpClient')>(), httpClient: { get: vi.fn(), post: vi.fn() } }))
beforeEach(() => vi.clearAllMocks())
describe('assignments REST contract', () => {
  it.each([
    ['getApplication', ['app'], '/applications/app', undefined],
    ['listUsers', ['app', 'Lucía', 1, 8], '/applications/app/users', { params: { query: 'Lucía', page: 1, size: 8 } }],
    ['listRoles', ['app'], '/applications/app/roles', undefined],
    ['listUserRoles', ['app', 'user/id'], '/applications/app/users/user%2Fid/roles', undefined],
    ['getChange', ['op'], '/access-changes/op', undefined],
    ['listChanges', ['app', 0, 20], '/access-changes', { params: { applicationId: 'app', page: 0, size: 20 } }],
  ] as const)('%s uses its public endpoint', async (method, args, url, config) => {
    vi.mocked(httpClient.get).mockResolvedValue({ data: { marker: true } })
    const call = assignmentsService[method] as (...args: readonly (string | number)[]) => Promise<unknown>
    expect(await call(...args)).toEqual({ marker: true })
    expect(httpClient.get).toHaveBeenCalledWith(...(config ? [url, config] : [url]))
  })
  it('finds the exact user through the module-owned directory read across pages', async () => {
    const user = { id: 'u', displayName: 'Lucía', email: 'l@example.test' }
    vi.mocked(httpClient.get).mockResolvedValueOnce({ data: { content: [], totalPages: 2 } }).mockResolvedValueOnce({ data: { content: [user], totalPages: 2 } })
    expect(await assignmentsService.findUser('app', 'u')).toEqual(user)
    expect(httpClient.get).toHaveBeenNthCalledWith(2, '/applications/app/users', { params: { query: 'u', page: 1, size: 100 } })
  })
  it('looks the user up by the email hint first, since providers may filter by email only', async () => {
    const user = { id: 'u', displayName: 'Lucía', email: 'l@example.test' }
    vi.mocked(httpClient.get).mockResolvedValueOnce({ data: { content: [user], totalPages: 1 } })
    expect(await assignmentsService.findUser('app', 'u', 'l@example.test')).toEqual(user)
    expect(httpClient.get).toHaveBeenCalledTimes(1)
    expect(httpClient.get).toHaveBeenCalledWith('/applications/app/users', { params: { query: 'l@example.test', page: 0, size: 100 } })
  })
  it('falls back to the id query when the email hint finds nobody', async () => {
    const user = { id: 'u', displayName: 'Lucía', email: 'l@example.test' }
    vi.mocked(httpClient.get).mockResolvedValueOnce({ data: { content: [], totalPages: 0 } }).mockResolvedValueOnce({ data: { content: [user], totalPages: 1 } })
    expect(await assignmentsService.findUser('app', 'u', 'stale@example.test')).toEqual(user)
    expect(httpClient.get).toHaveBeenNthCalledWith(2, '/applications/app/users', { params: { query: 'u', page: 0, size: 100 } })
  })
  it('does not invent a missing directory user', async () => {
    vi.mocked(httpClient.get).mockResolvedValue({ data: { content: [], totalPages: 0 } })
    expect(await assignmentsService.findUser('app', 'missing')).toBeNull()
  })
  it('sends the same explicit intent key on retry and exposes replay', async () => {
    const payload = { applicationId: 'app', userId: 'u', roleId: 'r', action: 'ASSIGN' as const }
    vi.mocked(httpClient.post).mockResolvedValueOnce({ data: { id: 'op' }, status: 201 }).mockResolvedValueOnce({ data: { id: 'op' }, status: 200 })
    expect(await assignmentsService.createChange(payload, 'intent')).toEqual({ change: { id: 'op' }, replayed: false })
    expect(await assignmentsService.createChange(payload, 'intent')).toEqual({ change: { id: 'op' }, replayed: true })
    expect(httpClient.post).toHaveBeenNthCalledWith(1, '/access-changes', payload, { headers: { 'Idempotency-Key': 'intent' } })
    expect(httpClient.post).toHaveBeenNthCalledWith(2, '/access-changes', payload, { headers: { 'Idempotency-Key': 'intent' } })
  })
  it('reconciles without creating another change', async () => {
    vi.mocked(httpClient.post).mockResolvedValue({ data: { id: 'op', verification: 'DIFFERENT' } })
    expect(await assignmentsService.reconcile('op')).toEqual({ id: 'op', verification: 'DIFFERENT' })
    expect(httpClient.post).toHaveBeenCalledExactlyOnceWith('/access-changes/op/reconciliations')
  })
  it.each([404, 409, 422, 502, 504])('preserves problem detail status %i', async status => {
    const problem = { status, title: 'Problem', detail: 'Exact backend reason' }
    vi.mocked(httpClient.get).mockRejectedValue(problem)
    await expect(assignmentsService.listRoles('app')).rejects.toEqual(problem)
  })
})
