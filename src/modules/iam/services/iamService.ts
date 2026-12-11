import { httpClient } from '@/shared/http/httpClient'
export const iamService = {
 async signOut(): Promise<void> { await httpClient.post('/authentication/sign-out') },
}
