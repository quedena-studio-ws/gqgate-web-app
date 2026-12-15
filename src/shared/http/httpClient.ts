import axios from 'axios'

export interface ApiError {
  status: number
  title: string
  detail: string
  fieldErrors?: Record<string, string>
}
interface CsrfResource { headerName: string; token: string }
interface ProblemDetail { title?: string; detail?: string; fieldErrors?: Record<string, string>; errors?: Record<string, string> }

export const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  withCredentials: true,
  withXSRFToken: false,
})
let csrfRequest: Promise<CsrfResource> | undefined
export function resetCsrf(): void { csrfRequest = undefined }

function getCsrf(): Promise<CsrfResource> {
  if (!csrfRequest) {
    const request = httpClient.get<CsrfResource>('/authentication/csrf')
      .then(({ data }) => {
        if (!data.headerName || !data.token) throw new Error('Invalid CSRF response')
        return data
      })
      .catch((error: unknown) => {
        if (csrfRequest === request) csrfRequest = undefined
        throw error
      })
    csrfRequest = request
  }
  return csrfRequest
}
httpClient.interceptors.request.use(async (config) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(config.method?.toUpperCase() ?? '')) {
    const csrf = await getCsrf()
    config.headers.set(csrf.headerName, csrf.token)
  }
  return config
})

function isStringRecord(value: unknown): value is Record<string, string> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && Object.values(value).every(item => typeof item === 'string')
}

export function toApiError(error: unknown): ApiError {
  if (typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number' && !axios.isAxiosError(error)) {
    return {
      status: error.status,
      title: 'title' in error && typeof error.title === 'string' ? error.title : 'Request failed',
      detail: 'detail' in error && typeof error.detail === 'string' ? error.detail : 'Request failed',
      ...('fieldErrors' in error ? { fieldErrors: error.fieldErrors as Record<string, string> } : {}),
    }
  }
  if (axios.isAxiosError<ProblemDetail>(error)) {
    const problem = error.response?.data
    const status = error.response?.status ?? 0
    return {
      status,
      title: typeof problem?.title === 'string' ? problem.title : status ? 'Request failed' : 'Network error',
      detail: typeof problem?.detail === 'string' ? problem.detail : error.message,
      ...(problem?.fieldErrors ? { fieldErrors: problem.fieldErrors } : isStringRecord(problem?.errors) ? { fieldErrors: problem.errors } : {}),
    }
  }
  return { status: 0, title: 'Request failed', detail: error instanceof Error ? error.message : 'Unknown error' }
}
httpClient.interceptors.response.use(response => response, (error: unknown) => Promise.reject(toApiError(error)))
