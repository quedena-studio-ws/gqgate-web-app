export const profile = { holderId: 'elena', firstName: 'Elena', lastName: 'Morales', countryCode: 'PE', roles: ['ADMINISTRATOR'] }
const common = { connectorType: 'STANDARD', readTimeout: 'PT3S', writeTimeout: 'PT5S', verified: true, status: 'ENABLED' }
export const applications = [
  { ...common, id: '11111111-1111-1111-1111-111111111111', code: 'app_nomina_prod', name: 'Portal Nómina', baseUrl: 'https://nomina.empresa.com/admin', lastCheck: { status: 'SATISFACTORY', reason: null, checkedAt: '2026-12-01T17:42:00Z', roleCardinality: 'MULTIPLE' } },
  { ...common, id: '22222222-2222-2222-2222-222222222222', code: 'app_tesoreria_prod', name: 'Gestor Tesorería', baseUrl: 'https://tesoreria.empresa.com/admin', lastCheck: { status: 'SATISFACTORY', reason: null, checkedAt: '2026-12-01T17:38:00Z', roleCardinality: 'SINGLE' } },
  { ...common, id: '33333333-3333-3333-3333-333333333333', code: 'app_proveedores_prod', name: 'Portal Proveedores', baseUrl: 'https://proveedores.empresa.com/admin', status: 'DISABLED', lastCheck: { status: 'SATISFACTORY', reason: null, checkedAt: '2026-11-28T09:15:00Z', roleCardinality: 'MULTIPLE' } },
]
export const newApplication = { ...common, id: '44444444-4444-4444-4444-444444444444', code: 'app_clientes_prod', name: 'Portal Clientes', baseUrl: 'https://clientes.empresa.com/admin', status: 'DISABLED', verified: false, lastCheck: null }
export const validationErrors = { code: 'Ya existe una aplicación con este código. Elige otro.', baseUrl: 'Dirección no permitida. Usa una dirección autorizada con https://.', credential: 'Falta la credencial. Pégala para registrar la aplicación.' }
