import { beforeEach, expect, it, vi } from 'vitest'
import { httpClient } from '@/shared/http/httpClient'
import { auditService } from './auditService'
vi.mock('@/shared/http/httpClient', () => ({ httpClient: { get: vi.fn() } }))
beforeEach(() => vi.clearAllMocks())
it('maps every filter and zero-based pagination to the audit endpoint', async () => {
  const page = { content: [], page: 2, size: 8, totalElements: 0, totalPages: 0 }
  vi.mocked(httpClient.get).mockResolvedValue({ data: page })
  const query = { from: '2026-12-01T00:00:00Z', to: '2026-12-02T23:59:59Z', actorId: 'actor', applicationId: 'app', action: 'ASSIGN_RESULT', result: 'CONFIRMED', page: 2, size: 8 }
  expect(await auditService.list(query)).toEqual(page)
  expect(httpClient.get).toHaveBeenCalledWith('/audit-events', { params: query })
})
it('preserves unfiltered reads and propagates problem details unchanged', async () => {
  vi.mocked(httpClient.get).mockResolvedValueOnce({ data: [] })
  expect(await auditService.listApplications()).toEqual([])
  expect(httpClient.get).toHaveBeenCalledWith('/applications')
  const error = { status: 400, title: 'Bad Request', detail: 'Invalid date range' }
  vi.mocked(httpClient.get).mockRejectedValueOnce(error)
  await expect(auditService.list({ page: 0, size: 8 })).rejects.toBe(error)
})
