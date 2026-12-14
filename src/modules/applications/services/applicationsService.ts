import { httpClient } from '@/shared/http/httpClient'
import type { ApplicationResource, RegisterApplicationResource, UpdateApplicationResource, GeneratedToken, SetApplicationAdministrationResource } from '../types/Application'

export const applicationsService = {
  async list(): Promise<ApplicationResource[]> {
    return (await httpClient.get<ApplicationResource[]>('/applications')).data
  },
  async get(id: string): Promise<ApplicationResource> {
    return (await httpClient.get<ApplicationResource>(`/applications/${encodeURIComponent(id)}`)).data
  },
  async register(payload: RegisterApplicationResource): Promise<ApplicationResource> {
    return (await httpClient.post<ApplicationResource>('/applications', payload)).data
  },
  async update(id: string, payload: UpdateApplicationResource): Promise<ApplicationResource> {
    return (await httpClient.put<ApplicationResource>(`/applications/${encodeURIComponent(id)}`, payload)).data
  },
  async generateToken(id: string): Promise<GeneratedToken> {
    return (await httpClient.post<GeneratedToken>(`/applications/${encodeURIComponent(id)}/token`)).data
  },
  async check(id: string): Promise<ApplicationResource> {
    return (await httpClient.post<ApplicationResource>(`/applications/${encodeURIComponent(id)}/connection-checks`)).data
  },
  async setAdministration(id: string, payload: SetApplicationAdministrationResource): Promise<ApplicationResource> {
    return (await httpClient.put<ApplicationResource>(`/applications/${encodeURIComponent(id)}/administration`, payload)).data
  },
}
