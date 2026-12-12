export const profile = { holderId: 'elena', firstName: 'Elena', lastName: 'Morales', countryCode: 'ES', roles: ['ADMINISTRATOR'] }
export const applications = {
  nomina: { id: 'nomina', code: 'app_nomina_prod', name: 'Portal Nómina', baseUrl: 'https://nomina.example', connectorType: 'STANDARD', readTimeout: 'PT5S', writeTimeout: 'PT5S', status: 'ENABLED', verified: true, lastCheck: { status: 'SATISFACTORY', reason: null, checkedAt: '2026-12-01T17:42:00Z', roleCardinality: 'MULTIPLE' } },
  tesoreria: { id: 'tesoreria', code: 'app_tesoreria_prod', name: 'Gestor Tesorería', baseUrl: 'https://tesoreria.example', connectorType: 'STANDARD', readTimeout: 'PT5S', writeTimeout: 'PT5S', status: 'ENABLED', verified: true, lastCheck: { status: 'SATISFACTORY', reason: null, checkedAt: '2026-12-01T17:38:00Z', roleCardinality: 'SINGLE' } },
}
export const roles = [
  { id: 'administrador_nomina', name: 'Administrador de nómina', description: 'Gestiona la planilla y la configuración del módulo.', permissions: ['gestionar_planilla', 'configurar_modulo', 'aprobar_cambios'] },
  { id: 'operador_altas', name: 'Operador de altas', description: 'Registra altas y bajas de personal.', permissions: ['crear_alta', 'editar_alta'] },
  { id: 'revisor_nomina', name: 'Revisor de nómina', description: 'Revisa y aprueba movimientos antes del cierre mensual.', permissions: ['ver_planilla', 'aprobar_movimientos'] },
  { id: 'auditor_lectura', name: 'Auditor de lectura', description: 'Consulta planillas y reportes sin poder modificarlos.', permissions: ['ver_planilla', 'ver_reportes'] },
  { id: 'soporte_nomina', name: 'Soporte de nómina', description: 'Atiende consultas de personal sobre su planilla.', permissions: ['ver_planilla', 'ver_consultas'] },
]
export const treasuryRoles = [
  { id: 'operador_tesoreria', name: 'Operador de tesorería', description: 'Registra movimientos de tesorería.', permissions: [] },
  { id: 'auditor_tesoreria', name: 'Auditor de tesorería', description: 'Consulta movimientos de tesorería.', permissions: [] },
]
export const users = [
  ['usr_9481a', 'Lucía Fernández', 'l.fernandez@empresa.es'], ['usr_2210m', 'Mateo Navarro', 'm.navarro@empresa.es'], ['usr_6130c', 'Camila Ortega', 'c.ortega@empresa.es'], ['usr_3055v', 'Valeria Soto', 'v.soto@empresa.es'], ['usr_7742a', 'Andrés Quispe', 'a.quispe@empresa.es'], ['usr_1189d', 'Daniela Paredes', 'd.paredes@empresa.es'], ['usr_5904s', 'Sebastián Ríos', 's.rios@empresa.es'], ['usr_8366r', 'Rocío Vargas', 'r.vargas@empresa.es'],
].map(([id, displayName, email]) => ({ id, displayName, email }))
export const treasuryUsers = [
  ['usr_tes_001', 'Álvaro Méndez', 'a.mendez@tesoreria.example'], ['usr_tes_002', 'Mía Salazar', 'm.salazar@tesoreria.example'], ['usr_tes_003', 'Bruno Rojas', 'b.rojas@tesoreria.example'], ['usr_tes_004', 'Sara Vega', 's.vega@tesoreria.example'], ['usr_tes_005', 'Diego Ponce', 'd.ponce@tesoreria.example'], ['usr_tes_006', 'Eva Torres', 'e.torres@tesoreria.example'], ['usr_tes_007', 'Leo Arias', 'l.arias@tesoreria.example'], ['usr_tes_008', 'Inés Soto', 'i.soto@tesoreria.example'],
].map(([id, displayName, email]) => ({ id, displayName, email }))
export function operation(overrides = {}) {
  return { id: 'op_7419b', applicationId: 'nomina', userId: 'usr_6130c', roleId: 'operador_altas', action: 'ASSIGN', actorId: 'elena', status: 'UNCERTAIN', reason: null, createdAt: '2026-12-02T10:02:00Z', updatedAt: '2026-12-02T10:03:00Z', verification: null, observedAt: null, unresolved: true, confirmed: false, note: null, ...overrides }
}
export function scenario(code) {
  const treasury = ['D05', 'E08', 'E09'].includes(code)
  const userId = treasury ? 'usr_tes_001' : code === 'E05' ? 'usr_2210m' : code === 'E06' ? 'usr_7742a' : code.startsWith('F') && code !== 'F05' ? 'usr_6130c' : 'usr_9481a'
  return { code, applicationId: treasury ? 'tesoreria' : 'nomina', userId, currentRoles: treasury ? [treasuryRoles[0]] : code === 'E05' ? [roles[0]] : code === 'E06' ? [] : code === 'E13' ? [roles[3]] : [roles[2], roles[3]], operation: operation(code === 'F05' ? { id: 'op_7425w', action: 'REMOVE', userId: 'usr_9481a' } : {}) }
}
