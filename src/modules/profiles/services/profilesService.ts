import { httpClient } from '@/shared/http/httpClient'
import type { ProfileResource, ReplaceProfileResource } from '../types/Profile'
export const profilesService = {
 async getMe(): Promise<ProfileResource> { return (await httpClient.get<ProfileResource>('/profiles/me')).data },
 async replaceMe(payload: ReplaceProfileResource): Promise<ProfileResource> { return (await httpClient.put<ProfileResource>('/profiles/me', payload)).data },
}
