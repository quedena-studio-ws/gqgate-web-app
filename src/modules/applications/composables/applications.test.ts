import { beforeEach, expect, it, vi } from 'vitest'
import { applicationsService } from '../services/applicationsService'
import { useApplications } from './useApplications'
import { useApplicationForm } from './useApplicationForm'
import { useApplicationConnection } from './useApplicationConnection'
import type { ApplicationResource } from '../types/Application'

vi.mock('../services/applicationsService')
const application: ApplicationResource = { id: 'payroll', code: 'app_nomina_prod', name: 'Portal Nómina', baseUrl: 'https://nomina.empresa.com/admin', connectorType: 'STANDARD', readTimeout: 'PT3S', writeTimeout: 'PT5S', status: 'ENABLED', verified: true, lastCheck: { status: 'SATISFACTORY', reason: null, checkedAt: '2026-12-01T17:42:00Z', roleCardinality: 'MULTIPLE' } }
beforeEach(() => vi.resetAllMocks())
it('loads applications and derives summary and status from API state', async () => {
  vi.mocked(applicationsService.list).mockResolvedValue([application, { ...application, id: 'new', verified: false, status: 'DISABLED', lastCheck: null }])
  const vm = useApplications()
  const pending = vm.load()
  expect(vm.loading.value).toBe(true)
  await pending
  expect(vm.loading.value).toBe(false)
  expect(vm.summary.value).toBe('2 registradas · 1 conectada · 1 sin comprobar')
  expect(vm.cards.value.map(card => card.status.label)).toEqual(['Conectada', 'Sin comprobar'])
})
it('renders all four status edges and summarizes server state without counts', async () => {
  vi.mocked(applicationsService.list).mockResolvedValue([
    application,
    { ...application, id: 'failed', verified: false, lastCheck: { ...application.lastCheck!, status: 'FAILED' } },
    { ...application, id: 'disabled', status: 'DISABLED' },
    { ...application, id: 'new', verified: false, status: 'DISABLED', lastCheck: null },
  ])
  const vm = useApplications()
  await vm.load()
  expect(vm.cards.value.map(card => card.status)).toEqual([
    { label: 'Conectada', tone: 'success' }, { label: 'Con falla', tone: 'danger' },
    { label: 'Deshabilitada', tone: 'neutral' }, { label: 'Sin comprobar', tone: 'neutral' },
  ])
  expect(vm.summary.value).toBe('4 registradas · 1 conectada · 1 con falla · 1 deshabilitada · 1 sin comprobar')
})
it('marks edited configuration as unverified rather than connected from its historical check', async () => {
  vi.mocked(applicationsService.list).mockResolvedValue([{ ...application, verified: false }])
  const vm = useApplications()
  await vm.load()
  expect(vm.cards.value[0]?.status.label).toBe('Sin comprobar')
  expect(vm.summary.value).toBe('1 registrada · 1 sin comprobar')
})
it('exposes list failure without fake applications', async () => {
  vi.mocked(applicationsService.list).mockRejectedValue({ status: 500, detail: 'Unavailable' })
  const vm = useApplications()
  await vm.load()
  expect(vm.data.value).toEqual([])
  expect(vm.error.value).toBe('No se pudieron cargar las aplicaciones. Vuelve a intentarlo.')
})
it('validates required fields before sending any registration', async () => {
  const vm = useApplicationForm()
  expect(await vm.save()).toBeNull()
  expect(vm.fieldErrors.value).toMatchObject({ code: expect.any(String), name: expect.any(String), baseUrl: expect.any(String), credential: 'Falta la credencial. Pégala para registrar la aplicación.' })
  expect(applicationsService.register).not.toHaveBeenCalled()
})
it('registers with durations converted from milliseconds and clears credentials', async () => {
  vi.mocked(applicationsService.register).mockResolvedValue(application)
  const vm = useApplicationForm()
  Object.assign(vm.form.value, { code: application.code, name: application.name, baseUrl: application.baseUrl, credential: 'test-secret', readTimeout: '3000', writeTimeout: '5000' })
  expect(await vm.save()).toEqual(application)
  expect(applicationsService.register).toHaveBeenCalledWith({ code: application.code, name: application.name, baseUrl: application.baseUrl, connectorType: 'STANDARD', credential: 'test-secret', readTimeout: 'PT3S', writeTimeout: 'PT5S' })
  expect(vm.form.value.credential).toBe('')
})
it.each([0, -1, 0.5, Number.MAX_SAFE_INTEGER + 1])('rejects invalid millisecond timeout %s without a request', async timeout => {
  const vm = useApplicationForm()
  Object.assign(vm.form.value, { code: 'code', name: 'Name', baseUrl: 'https://example.com', credential: 'test', readTimeout: String(timeout) })
  expect(await vm.save()).toBeNull()
  expect(vm.fieldErrors.value.readTimeout).toBeTruthy()
  expect(applicationsService.register).not.toHaveBeenCalled()
})
it.each([['code', 80, true], ['code', 81, false], ['name', 150, true], ['name', 151, false]] as const)('validates the backend %s length boundary %s', async (field, length, accepted) => {
  vi.mocked(applicationsService.register).mockResolvedValue(application)
  const vm = useApplicationForm()
  Object.assign(vm.form.value, { code: 'code', name: 'Name', baseUrl: 'https://example.com', credential: 'test' })
  vm.form.value[field] = 'a'.repeat(length)
  const result = await vm.save()
  expect(result !== null).toBe(accepted)
  expect(applicationsService.register).toHaveBeenCalledTimes(accepted ? 1 : 0)
  expect(vm.data.value).toEqual(accepted ? application : null)
})
it('maps duplicate code without changing the application or navigating', async () => {
  vi.mocked(applicationsService.register).mockRejectedValue({ status: 409, detail: 'Application code already exists' })
  const vm = useApplicationForm()
  Object.assign(vm.form.value, { code: 'duplicate', name: 'Name', baseUrl: 'http://localhost:8080/admin', credential: 'test' })
  expect(await vm.save()).toBeNull()
  expect(vm.fieldErrors.value.code).toBe('Ya existe una aplicación con este código. Elige otro.')
  expect(vm.data.value).toBeNull()
})
it('maps fieldErrors and detail-only 400 failures without inventing field blame', async () => {
  vi.mocked(applicationsService.get).mockResolvedValue(application)
  const vm = useApplicationForm('payroll')
  await vm.load()
  vi.mocked(applicationsService.update).mockRejectedValueOnce({ status: 400, detail: 'Invalid', fieldErrors: { baseUrl: 'Destino no permitido; se conserva la conexión.' } }).mockRejectedValueOnce({ status: 400, detail: 'Invalid application configuration' })
  expect(await vm.save()).toBeNull()
  expect(vm.fieldErrors.value.baseUrl).toBe('Destino no permitido; se conserva la conexión.')
  expect(vm.data.value).toEqual(application)
  expect(await vm.save()).toBeNull()
  expect(vm.fieldErrors.value).toEqual({})
  expect(vm.error.value?.detail).toBe('Invalid application configuration')
})
it('updates without changing code, id or credentials', async () => {
  vi.mocked(applicationsService.get).mockResolvedValue(application)
  vi.mocked(applicationsService.update).mockResolvedValue({ ...application, name: 'Renamed', verified: false })
  const vm = useApplicationForm('payroll')
  await vm.load()
  vm.form.value.name = 'Renamed'
  expect((await vm.save())?.name).toBe('Renamed')
  expect(applicationsService.update).toHaveBeenCalledWith('payroll', { name: 'Renamed', baseUrl: application.baseUrl, connectorType: 'STANDARD', readTimeout: 'PT3S', writeTimeout: 'PT5S' })
})
it('checks successfully and shows only server evidence', async () => {
  vi.mocked(applicationsService.get).mockResolvedValue(application)
  vi.mocked(applicationsService.check).mockResolvedValue(application)
  const vm = useApplicationConnection()
  await vm.load('payroll')
  expect(await vm.check()).toBe(true)
  expect(vm.checkVisible.value).toBe(true)
  expect(vm.data.value).toEqual(application)
})
it('refreshes persisted check failure after 422 and does not enable administration', async () => {
  const failed = { ...application, verified: false, lastCheck: { ...application.lastCheck!, status: 'FAILED' as const, reason: 'Credential rejected' } }
  vi.mocked(applicationsService.get).mockResolvedValueOnce(application).mockResolvedValueOnce(failed)
  vi.mocked(applicationsService.check).mockRejectedValue({ status: 422, detail: 'Credential rejected' })
  const vm = useApplicationConnection()
  await vm.load('payroll')
  expect(await vm.check()).toBe(false)
  expect(vm.data.value).toEqual(failed)
  expect(vm.error.value?.status).toBe(422)
  expect(applicationsService.setAdministration).not.toHaveBeenCalled()
})
it('uses the atomic backend check-and-enable and leaves disabled on failed verification', async () => {
  const disabled = { ...application, status: 'DISABLED' as const }
  vi.mocked(applicationsService.get).mockResolvedValue(disabled)
  vi.mocked(applicationsService.setAdministration).mockRejectedValue({ status: 422, detail: 'Failed' })
  const vm = useApplicationConnection()
  await vm.load('payroll')
  expect(await vm.enable()).toBe(false)
  expect(vm.data.value?.status).toBe('DISABLED')
  expect(applicationsService.setAdministration).toHaveBeenCalledWith('payroll', { enabled: true })
  expect(applicationsService.check).not.toHaveBeenCalled()
})
it('enables atomically and disables without an extra remote check', async () => {
  vi.mocked(applicationsService.get).mockResolvedValue({ ...application, status: 'DISABLED' })
  vi.mocked(applicationsService.check).mockResolvedValue({ ...application, status: 'DISABLED' })
  vi.mocked(applicationsService.setAdministration).mockResolvedValueOnce(application).mockResolvedValueOnce({ ...application, status: 'DISABLED' })
  const vm = useApplicationConnection()
  await vm.load('payroll')
  expect(await vm.enable()).toBe(true)
  expect(applicationsService.setAdministration).toHaveBeenNthCalledWith(1, 'payroll', { enabled: true })
  expect(await vm.disable()).toBe(true)
  expect(vm.data.value?.status).toBe('DISABLED')
  expect(applicationsService.check).not.toHaveBeenCalled()
})
it('uses reactive route identity and clears the old form when switching applications', async () => {
  let id: string | undefined = 'payroll'
  vi.mocked(applicationsService.get).mockResolvedValue(application)
  const vm = useApplicationForm(() => id)
  await vm.load()
  expect(vm.form.value.code).toBe(application.code)
  id = undefined
  await vm.load()
  expect(vm.data.value).toBeNull()
  expect(vm.form.value.code).toBe('')
  expect(vm.form.value.credential).toBe('')
})
it('does not show a stale check result after switching applications', async () => {
  let finish!: (result: ApplicationResource) => void
  vi.mocked(applicationsService.get).mockResolvedValueOnce(application).mockResolvedValueOnce({ ...application, id: 'other', name: 'Other application' })
  vi.mocked(applicationsService.check).mockReturnValue(new Promise(resolve => { finish = resolve }))
  const vm = useApplicationConnection()
  await vm.load('payroll')
  const oldCheck = vm.check()
  await vm.load('other')
  finish(application)
  expect(await oldCheck).toBe(false)
  expect(vm.data.value?.id).toBe('other')
  expect(vm.checkVisible.value).toBe(false)
})
it('does not treat a 200 FAILED resource as a successful check', async () => {
  vi.mocked(applicationsService.get).mockResolvedValue(application)
  vi.mocked(applicationsService.check).mockResolvedValue({ ...application, verified: false, lastCheck: { ...application.lastCheck!, status: 'FAILED' } })
  const vm = useApplicationConnection()
  await vm.load('payroll')
  expect(await vm.check()).toBe(false)
  expect(vm.checkSucceeded.value).toBe(false)
})
it('preserves configuration and credential on 422 replacement; clears on close and success', async () => {
  vi.mocked(applicationsService.get).mockResolvedValue(application)
  vi.mocked(applicationsService.replaceCredential).mockRejectedValueOnce({ status: 422, detail: 'Rejected' }).mockResolvedValueOnce(application)
  const vm = useApplicationConnection()
  await vm.load('payroll')
  vm.openCredential()
  vm.credential.value = 'new-test-secret'
  expect(await vm.replaceCredential()).toBe(false)
  expect(vm.credentialRejected.value).toBe(true)
  expect(vm.data.value).toEqual(application)
  expect(vm.credentialOpen.value).toBe(true)
  expect(await vm.replaceCredential()).toBe(true)
  expect(vm.credential.value).toBe('')
  expect(vm.credentialOpen.value).toBe(false)
  vm.openCredential()
  vm.credential.value = 'discarded'
  vm.closeCredential()
  expect(vm.credential.value).toBe('')
})
