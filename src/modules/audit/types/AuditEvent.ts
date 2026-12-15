export interface AuditEventResource {
  id: string
  eventId: string
  occurredAt: string
  actorId: string
  sourceContext: string
  action: string
  result: string
  applicationId: string | null
  remoteUserId: string | null
  remoteRoleId: string | null
  correlationId: string
  detail: string | null
}
export interface Page<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number }
export interface AuditFilters { from: string; to: string; actorId: string; applicationId: string; action: string; result: string }
export interface AuditQuery extends Partial<AuditFilters> { page: number; size: number }
export interface AuditApplicationResource {
  id: string; code: string; name: string; baseUrl: string; connectorType: string
  readTimeout: string; writeTimeout: string; status: string; verified: boolean
  lastCheck: { status: string; reason: string | null; checkedAt: string; roleCardinality: string | null } | null
}
export type FilterKey = Exclude<keyof AuditFilters, 'from' | 'to'>
export interface AuditOption { value: string; label: string }
export const actionOptions: AuditOption[] = [
  { value: '', label: 'Todos' },
  { value: 'ASSIGN_RESULT', label: 'Asignar rol' },
  { value: 'REMOVE_RESULT', label: 'Retirar rol' },
  { value: 'APPLICATION_CONNECTION_CHECKED', label: 'Comprobar conexión' },
  { value: 'APPLICATION_TOKEN_GENERATED', label: 'Token generado' },
  { value: 'APPLICATION_TOKEN_REGENERATED', label: 'Token regenerado' },
  { value: 'ASSIGN_INTENT', label: 'Preparar asignación' },
  { value: 'REMOVE_INTENT', label: 'Preparar retiro' },
  { value: 'ASSIGN_RECONCILIATION', label: 'Conciliar asignación' },
  { value: 'REMOVE_RECONCILIATION', label: 'Conciliar retiro' },
  { value: 'APPLICATION_REGISTERED', label: 'Registrar aplicación' },
  { value: 'APPLICATION_UPDATED', label: 'Editar aplicación' },
  { value: 'APPLICATION_ADMINISTRATION_ENABLE_REQUESTED', label: 'Habilitar administración' },
  { value: 'APPLICATION_ADMINISTRATION_DISABLED', label: 'Deshabilitar administración' },
  { value: 'CONSOLE_ACTION', label: 'Acción de consola' },
  { value: 'CONSOLE_ACTION_REQUESTED', label: 'Preparar acción de consola' },
]
export const actionLabels: Readonly<Record<string, string>> = {
  ...Object.fromEntries(actionOptions.map(option => [option.value, option.label])),
  APPLICATION_CREDENTIAL_REPLACED: 'Reemplazar credencial',
}
export const resultOptions: AuditOption[] = [
  { value: '', label: 'Todos' }, { value: 'CONFIRMED', label: 'Confirmada' },
  { value: 'REJECTED', label: 'Rechazada' }, { value: 'UNCERTAIN', label: 'Por confirmar' },
  { value: 'SATISFACTORY', label: 'Correcta' }, { value: 'PREPARED', label: 'Preparada' },
  { value: 'FAILED', label: 'Fallida' }, { value: 'UNVERIFIABLE', label: 'No verificable' },
  { value: 'VERIFIED_DESIRED', label: 'Estado deseado verificado' }, { value: 'DIFFERENT', label: 'Estado diferente' },
  { value: 'REGISTERED', label: 'Registrada' }, { value: 'UPDATED', label: 'Actualizada' },
  { value: 'REPLACED', label: 'Reemplazada' }, { value: 'ENABLED', label: 'Habilitada' },
  { value: 'DISABLED', label: 'Deshabilitada' },
]
