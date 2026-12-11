import { httpClient } from '@/shared/http/httpClient'
import type { ProfileResource } from '../types/Profile'
export const profilesService = {
  async getMe(): Promise<ProfileResource> { return (await httpClient.get<ProfileResource>('/profiles/me')).data },
}
