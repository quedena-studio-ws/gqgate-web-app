import { beforeEach, describe, expect, it, vi } from 'vitest'
import { httpClient } from '@/shared/http/httpClient'
import { applicationsService } from './applicationsService'

vi.mock('@/shared/http/httpClient', async importOriginal => {
  const original = await importOriginal<typeof import('@/shared/http/httpClient')>()
  return { ...original, httpClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }
})
beforeEach(() => vi.clearAllMocks())
describe('applications REST contract', () => {
  const resource = { id: 'app-id', code: 'payroll', name: 'Portal Nómina' }
  const config = { name: 'Portal Nómina', baseUrl: 'https://nomina.empresa.com/admin', connectorType: 'STANDARD' as const, readTimeout: 'PT3S', writeTimeout: 'PT5S' }
  it('lists the unmodified resources', async () => {
    vi.mocked(httpClient.get).mockResolvedValue({ data: [resource] })
    expect(await applicationsService.list()).toEqual([resource])
    expect(httpClient.get).toHaveBeenCalledWith('/applications')
  })
  it('reads one application', async () => {
    vi.mocked(httpClient.get).mockResolvedValue({ data: resource })
    expect(await applicationsService.get('app-id')).toEqual(resource)
    expect(httpClient.get).toHaveBeenCalledWith('/applications/app-id')
  })
  it('registers with a write-only credential and ISO durations', async () => {
    vi.mocked(httpClient.post).mockResolvedValue({ data: resource })
    const payload = { ...config, code: 'payroll', credential: 'test-credential' }
    expect(await applicationsService.register(payload)).toEqual(resource)
    expect(httpClient.post).toHaveBeenCalledWith('/applications', payload)
  })
  it('updates configuration without immutable fields', async () => {
    vi.mocked(httpClient.put).mockResolvedValue({ data: resource })
    expect(await applicationsService.update('app-id', config)).toEqual(resource)
    expect(httpClient.put).toHaveBeenCalledWith('/applications/app-id', config)
  })
  it('replaces the credential', async () => {
    vi.mocked(httpClient.put).mockResolvedValue({ data: resource })
    expect(await applicationsService.replaceCredential('app-id', { credential: 'replacement' })).toEqual(resource)
    expect(httpClient.put).toHaveBeenCalledWith('/applications/app-id/credential', { credential: 'replacement' })
  })
  it('checks the connection without inventing diagnostic fields', async () => {
    vi.mocked(httpClient.post).mockResolvedValue({ data: resource })
    expect(await applicationsService.check('app-id')).toEqual(resource)
    expect(httpClient.post).toHaveBeenCalledWith('/applications/app-id/connection-checks')
  })
  it.each([true, false])('sets administration to %s', async enabled => {
    vi.mocked(httpClient.put).mockResolvedValue({ data: resource })
    expect(await applicationsService.setAdministration('app-id', { enabled })).toEqual(resource)
    expect(httpClient.put).toHaveBeenCalledWith('/applications/app-id/administration', { enabled })
  })
  it.each([400, 409, 422])('preserves ProblemDetail status %s, detail and optional field errors', async status => {
    const problem = { status, title: 'Rejected', detail: 'Application request rejected', fieldErrors: { baseUrl: 'Destination rejected' } }
    vi.mocked(httpClient.post).mockRejectedValue(problem)
    await expect(applicationsService.register({ ...config, code: 'payroll', credential: 'test' })).rejects.toEqual(problem)
  })
})
