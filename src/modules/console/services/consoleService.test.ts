import { beforeEach, expect, it, vi } from 'vitest'
import { httpClient } from '@/shared/http/httpClient'
import { consoleService } from './consoleService'
vi.mock('@/shared/http/httpClient', async importOriginal => ({ ...await importOriginal<typeof import('@/shared/http/httpClient')>(), httpClient: { get: vi.fn(), post: vi.fn() } }))
beforeEach(() => { vi.clearAllMocks(); vi.mocked(httpClient.get).mockResolvedValue({ data: { marker: true } }); vi.mocked(httpClient.post).mockResolvedValue({ data: { status: 'CONFIRMED' } }) })
it('reads the catalog, metrics with and without period and resources from the selected application', async () => {
  await consoleService.getApplication('app')
  expect(httpClient.get).toHaveBeenLastCalledWith('/applications/app')
  await consoleService.getCatalog('app/1')
  expect(httpClient.get).toHaveBeenLastCalledWith('/applications/app%2F1/console/catalog')
  await consoleService.getMetric('app', 'users.registered')
  expect(httpClient.get).toHaveBeenLastCalledWith('/applications/app/console/metrics/users.registered')
  await consoleService.getMetric('app', 'movements.daily', { from: '2026-12-01', to: '2026-12-15' })
  expect(httpClient.get).toHaveBeenLastCalledWith('/applications/app/console/metrics/movements.daily', { params: { from: '2026-12-01', to: '2026-12-15' } })
  await consoleService.listResource('app', 'banks', ' BCP ', 1, 10)
  expect(httpClient.get).toHaveBeenLastCalledWith('/applications/app/console/resources/banks', { params: { page: 1, size: 10, query: 'BCP' } })
  await consoleService.listResource('app', 'banks', '', 0, 10)
  expect(httpClient.get).toHaveBeenLastCalledWith('/applications/app/console/resources/banks', { params: { page: 0, size: 10 } })
})
it('sends actions with the idempotency key and the item only for item actions', async () => {
  await consoleService.execute('app', 'banks', 'create', null, { name: 'BCP' }, 'key-1')
  expect(httpClient.post).toHaveBeenLastCalledWith('/applications/app/console/resources/banks/actions/create', { fields: { name: 'BCP' } }, { headers: { 'Idempotency-Key': 'key-1' } })
  await consoleService.execute('app', 'banks', 'rename', 'b1', {}, 'key-2')
  expect(httpClient.post).toHaveBeenLastCalledWith('/applications/app/console/resources/banks/actions/rename', { itemId: 'b1', fields: {} }, { headers: { 'Idempotency-Key': 'key-2' } })
})
