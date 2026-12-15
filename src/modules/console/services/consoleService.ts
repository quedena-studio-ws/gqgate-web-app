import { httpClient } from '@/shared/http/httpClient'
import type { ActionOutcome, ConsoleApplication, ConsoleCatalog, FieldValue, MetricData, Period, ResourcePage } from '../types/Console'
const base = (applicationId: string) => `/applications/${encodeURIComponent(applicationId)}/console`
export const consoleService = {
  async getApplication(applicationId: string): Promise<ConsoleApplication> {
    return (await httpClient.get<ConsoleApplication>(`/applications/${encodeURIComponent(applicationId)}`)).data
  },
  async getCatalog(applicationId: string): Promise<ConsoleCatalog> {
    return (await httpClient.get<ConsoleCatalog>(`${base(applicationId)}/catalog`)).data
  },
  async getMetric(applicationId: string, metricId: string, period?: Period): Promise<MetricData> {
    const url = `${base(applicationId)}/metrics/${encodeURIComponent(metricId)}`
    return (period ? await httpClient.get<MetricData>(url, { params: { from: period.from, to: period.to } }) : await httpClient.get<MetricData>(url)).data
  },
  async listResource(applicationId: string, resourceId: string, query: string, page: number, size: number): Promise<ResourcePage> {
    const params: Record<string, string | number> = { page, size }
    if (query.trim()) params.query = query.trim()
    return (await httpClient.get<ResourcePage>(`${base(applicationId)}/resources/${encodeURIComponent(resourceId)}`, { params })).data
  },
  async execute(applicationId: string, resourceId: string, actionId: string, itemId: string | null, fields: Record<string, FieldValue>, key: string): Promise<ActionOutcome> {
    const body = itemId === null ? { fields } : { itemId, fields }
    return (await httpClient.post<ActionOutcome>(`${base(applicationId)}/resources/${encodeURIComponent(resourceId)}/actions/${encodeURIComponent(actionId)}`, body, { headers: { 'Idempotency-Key': key } })).data
  },
}
