export interface LastCheckResource {
  status: 'SATISFACTORY' | 'FAILED' | 'UNVERIFIABLE'
  reason: string | null
  checkedAt: string
  roleCardinality: 'SINGLE' | 'MULTIPLE' | null
}
export interface ApplicationResource {
  id: string
  code: string
  name: string
  baseUrl: string
  connectorType: 'STANDARD'
  readTimeout: string
  writeTimeout: string
  status: 'ENABLED' | 'DISABLED'
  verified: boolean
  lastCheck: LastCheckResource | null
}
export interface UpdateApplicationResource {
  name: string
  baseUrl: string
  connectorType: 'STANDARD'
  readTimeout?: string | null
  writeTimeout?: string | null
}
export interface RegisterApplicationResource extends UpdateApplicationResource {
  code: string
  credential: string
}
export interface ReplaceApplicationCredentialResource { credential: string }
export interface SetApplicationAdministrationResource { enabled: boolean }
