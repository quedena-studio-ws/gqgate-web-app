import { expect, it, vi } from 'vitest'
import { httpClient } from '@/shared/http/httpClient'
import { iamService } from './iamService'
vi.mock('@/shared/http/httpClient', () => ({ httpClient: { post: vi.fn() } }))
it('posts credentials and returns the exact user resource', async () => {
  const user = { id: 'u', email: 'elena@example.com', roles: ['ADMINISTRATOR'] }
  vi.mocked(httpClient.post).mockResolvedValue({ data: user })
  const payload = { email: user.email, password: 'secret' }
  expect(await iamService.signIn(payload)).toEqual(user)
  expect(httpClient.post).toHaveBeenCalledWith('/authentication/sign-in', payload)
})
it('preserves sign-out through the central client', async () => {
  await iamService.signOut()
  expect(httpClient.post).toHaveBeenCalledWith('/authentication/sign-out')
})
