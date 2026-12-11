import { httpClient } from '@/shared/http/httpClient'
import type { AccessChangeResource, ApplicationResource, CreateAccessChangeResource, Page, RemoteRole, RemoteUser } from '../types/Assignment'
const applicationPath = (id: string) => `/applications/${encodeURIComponent(id)}`
const changePath = (id: string) => `/access-changes/${encodeURIComponent(id)}`
export const assignmentsService = {
  async getApplication(id: string): Promise<ApplicationResource> { return (await httpClient.get<ApplicationResource>(applicationPath(id))).data },
  async listUsers(id: string, query = '', page = 0, size = 8): Promise<Page<RemoteUser>> { return (await httpClient.get<Page<RemoteUser>>(`${applicationPath(id)}/users`, { params: { query, page, size } })).data },
  async listRoles(id: string): Promise<RemoteRole[]> { return (await httpClient.get<RemoteRole[]>(`${applicationPath(id)}/roles`)).data },
  async listUserRoles(id: string, userId: string): Promise<RemoteRole[]> { return (await httpClient.get<RemoteRole[]>(`${applicationPath(id)}/users/${encodeURIComponent(userId)}/roles`)).data },
  async getChange(id: string): Promise<AccessChangeResource> { return (await httpClient.get<AccessChangeResource>(changePath(id))).data },
  async listChanges(applicationId: string, page = 0, size = 20): Promise<Page<AccessChangeResource>> { return (await httpClient.get<Page<AccessChangeResource>>('/access-changes', { params: { applicationId, page, size } })).data },
  async createChange(payload: CreateAccessChangeResource, key: string): Promise<{ change: AccessChangeResource; replayed: boolean }> {
    const response = await httpClient.post<AccessChangeResource>('/access-changes', payload, { headers: { 'Idempotency-Key': key } })
    return { change: response.data, replayed: response.status === 200 }
  },
  async reconcile(id: string): Promise<AccessChangeResource> { return (await httpClient.post<AccessChangeResource>(`${changePath(id)}/reconciliations`)).data },
  async findUser(applicationId: string, userId: string): Promise<RemoteUser | null> {
    let page = 0
    let totalPages = 1
    while (page < totalPages) {
      const result = await assignmentsService.listUsers(applicationId, userId, page, 100)
      const user = result.content.find(user => user.id === userId)
      if (user) return user
      totalPages = result.totalPages
      page++
    }
    return null
  },
}
