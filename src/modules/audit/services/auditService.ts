import { httpClient } from '@/shared/http/httpClient'
import type { AuditApplicationResource, AuditEventResource, AuditQuery, Page } from '../types/AuditEvent'
export const auditService = {
  async list(query: AuditQuery): Promise<Page<AuditEventResource>> {
    const params = Object.fromEntries(Object.entries(query).filter(([, value]) => value !== '' && value !== undefined))
    const { data } = await httpClient.get<Page<AuditEventResource>>('/audit-events', { params })
    return data
  },
  async listApplications(): Promise<AuditApplicationResource[]> {
    const { data } = await httpClient.get<AuditApplicationResource[]>('/applications')
    return data
  },
}
