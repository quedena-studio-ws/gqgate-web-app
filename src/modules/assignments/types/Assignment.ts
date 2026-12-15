export interface RemoteUser { id: string; displayName: string | null; email: string | null }
export interface RemoteRole { id: string; name: string; description: string | null; permissions: string[] }
export interface Page<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number }
export interface LastCheckResource { status: string; reason: string | null; checkedAt: string; roleCardinality: string | null }
export interface ApplicationResource { id: string; code: string; name: string; baseUrl: string; connectorType: string; readTimeout: string; writeTimeout: string; status: string; verified: boolean; lastCheck: LastCheckResource | null }
export type Action = 'ASSIGN' | 'REMOVE'
export type ChangeStatus = 'PREPARED' | 'CONFIRMED' | 'REJECTED' | 'UNCERTAIN'
export type Verification = 'VERIFIED_DESIRED' | 'DIFFERENT' | 'UNVERIFIABLE'
export interface CreateAccessChangeResource { applicationId: string; userId: string; roleId: string; action: Action }
export interface AccessChangeResource extends CreateAccessChangeResource {
  id: string
  actorId: string
  status: ChangeStatus
  reason: string | null
  createdAt: string
  updatedAt: string
  verification: Verification | null
  observedAt: string | null
  unresolved: boolean
  confirmed: boolean
  note: string | null
}
