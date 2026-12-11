import { expect, it, vi } from 'vitest'
import { profilesService } from './profilesService'
import { httpClient } from '@/shared/http/httpClient'
vi.mock('@/shared/http/httpClient', () => ({ httpClient: { get: vi.fn(), put: vi.fn() } }))
it('gets the exact current-profile resource through the central client', async () => {
 const resource = { holderId: 'holder', firstName: null, lastName: null, countryCode: null, roles: ['ADMINISTRATOR'] }
 vi.mocked(httpClient.get).mockResolvedValue({ data: resource })
 expect(await profilesService.getMe()).toEqual(resource)
 expect(httpClient.get).toHaveBeenCalledWith('/profiles/me')
})
it('replaces exact profile fields and returns the resource', async () => {
 const payload = { firstName: 'Elena', lastName: 'Morales', countryCode: 'PE' }
 const resource = { ...payload, holderId: 'holder', roles: ['ADMINISTRATOR'] }
 vi.mocked(httpClient.put).mockResolvedValue({ data: resource })
 expect(await profilesService.replaceMe(payload)).toEqual(resource)
 expect(httpClient.put).toHaveBeenCalledWith('/profiles/me', payload)
})
