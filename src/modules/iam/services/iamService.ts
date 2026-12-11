import { httpClient } from '@/shared/http/httpClient'
import type { SignInResource, UserResource } from '../types/User'
export const iamService = {
 async signIn(payload: SignInResource): Promise<UserResource> { return (await httpClient.post<UserResource>('/authentication/sign-in', payload)).data },
 async signOut(): Promise<void> { await httpClient.post('/authentication/sign-out') },
}
