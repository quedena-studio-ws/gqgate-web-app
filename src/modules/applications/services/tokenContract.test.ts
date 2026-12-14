import { expect, it, vi } from 'vitest'
import { httpClient } from '@/shared/http/httpClient'
import { applicationsService } from './applicationsService'
vi.mock('@/shared/http/httpClient', () => ({ httpClient: { post: vi.fn() } }))
it('posts generation without a credential or a pre-check and returns the one-time resource', async () => {
  const generated = { tokenSha256: 'a'.repeat(64), environmentVariable: 'GQGATE_TOKEN_SHA256', generatedAt: '2026-12-01T17:42:00Z', application: { id: 'app/id', tokenConfigured: true } }
  vi.mocked(httpClient.post).mockResolvedValue({ data: generated })
  expect(await applicationsService.generateToken('app/id')).toEqual(generated)
  expect(httpClient.post).toHaveBeenCalledExactlyOnceWith('/applications/app%2Fid/token')
  expect(applicationsService).not.toHaveProperty('replaceCredential')
})
