import { beforeEach, expect, it, vi } from 'vitest'
import { ref, computed } from 'vue'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createToastPlugin } from '@/shared/composables/useToast'
import GToast from '@/shared/components/GToast.vue'
import ApplicationsView from './ApplicationsView.vue'
import ApplicationFormView from './ApplicationFormView.vue'
import ApplicationConnectionView from './ApplicationConnectionView.vue'
import { useApplications } from '../composables/useApplications'
import { useApplicationForm } from '../composables/useApplicationForm'
import { useApplicationConnection } from '../composables/useApplicationConnection'
import type { ApplicationResource } from '../types/Application'

vi.mock('../composables/useApplications')
vi.mock('../composables/useApplicationForm')
vi.mock('../composables/useApplicationConnection')
const app: ApplicationResource = { id: 'payroll', code: 'app_nomina_prod', name: 'Portal Nómina', baseUrl: 'https://nomina.empresa.com/admin', connectorType: 'STANDARD', status: 'ENABLED', verified: true, tokenConfigured: true, tokenGeneratedAt: '2026-12-01T17:42:00Z', readTimeout: 'PT3S', writeTimeout: 'PT5S', lastCheck: { status: 'SATISFACTORY', reason: null, checkedAt: '2026-12-01T17:42:00Z', roleCardinality: 'MULTIPLE' } }
async function mount(view: typeof ApplicationsView, path = '/applications') {
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/applications', name: 'applications', component: ApplicationsView },
    { path: '/applications/new', name: 'application-new', component: ApplicationFormView },
    { path: '/applications/:applicationId', name: 'application-connection', component: ApplicationConnectionView },
    { path: '/applications/:applicationId/edit', name: 'application-edit', component: ApplicationFormView },
    { path: '/applications/:applicationId/users', name: 'application-users', component: { template: '<p>Users</p>' } },
    { path: '/applications/:applicationId/roles', name: 'application-roles', component: { template: '<p>Roles</p>' } },
  ] })
  await router.push(path)
  await router.isReady()
  render({ components: { View: view, GToast }, template: '<View /><GToast />' }, { global: { plugins: [router, createToastPlugin()] } })
  return router
}
beforeEach(() => vi.clearAllMocks())
it('renders real door cards, summary and add actions without invented counts', async () => {
  vi.mocked(useApplications).mockReturnValue({ data: ref([app]), cards: computed(() => [{ ...app, status: { label: 'Conectada', tone: 'success' as const }, meta: ['Última comprobación 01/12 17:42, correcta'] }]), summary: computed(() => '1 registrada, 1 conectada'), loading: ref(false), error: ref(null), load: vi.fn() })
  await mount(ApplicationsView)
  expect(screen.getByText('1 registrada, 1 conectada')).toBeInTheDocument()
  expect(screen.getByText('Portal Nómina')).toBeInTheDocument()
  expect(screen.getByText('Última comprobación 01/12 17:42, correcta')).toBeInTheDocument()
  expect(screen.queryByText(/14 usuarios/)).toBeNull()
  expect(screen.getAllByRole('button', { name: /Registrar aplicación/ })).toHaveLength(2)
})
it('renders the empty state and routes to registration', async () => {
  vi.mocked(useApplications).mockReturnValue({ data: ref([]), cards: computed(() => []), summary: computed(() => 'Aún no hay aplicaciones registradas.'), loading: ref(false), error: ref(null), load: vi.fn() })
  const router = await mount(ApplicationsView)
  expect(screen.getByText('Aún no tienes aplicaciones conectadas')).toBeInTheDocument()
  await fireEvent.click(screen.getByRole('button', { name: /Registrar aplicación/ }))
  await waitFor(() => expect(router.currentRoute.value.name).toBe('application-new'))
})
it('renders registration validation errors, preserves input and does not navigate on rejection', async () => {
  const vm = { data: ref(null), form: ref({ code: 'app_nomina_prod', name: 'Portal Nómina (pruebas)', baseUrl: 'https://example.com', connectorType: 'STANDARD' as const, readTimeout: '', writeTimeout: '' }), loading: ref(false), error: ref({ status: 400, title: 'Rejected', detail: 'Invalid application request' }), fieldErrors: ref({ code: 'Ya existe una aplicación con este código. Elige otro.' }), load: vi.fn(), save: vi.fn().mockResolvedValue(null) }
  vi.mocked(useApplicationForm).mockReturnValue(vm)
  const router = await mount(ApplicationFormView, '/applications/new')
  expect(screen.getByLabelText('Código')).toHaveAttribute('aria-invalid', 'true')
  expect(screen.getByText(vm.fieldErrors.value.code)).toBeInTheDocument()
  expect(screen.queryByLabelText('Credencial')).toBeNull()
  await fireEvent.click(screen.getByRole('button', { name: 'Registrar aplicación' }))
  expect(vm.save).toHaveBeenCalledTimes(1)
  expect(router.currentRoute.value.name).toBe('application-new')
  expect(screen.getByLabelText('Código')).toHaveValue('app_nomina_prod')
  expect(screen.queryByText('Aplicación registrada')).toBeNull()
})
it('returns to the list with the exact registration toast', async () => {
  vi.mocked(useApplicationForm).mockReturnValue({ data: ref(null), form: ref({ code: '', name: '', baseUrl: '', connectorType: 'STANDARD', readTimeout: '', writeTimeout: '' }), loading: ref(false), error: ref(null), fieldErrors: ref({}), load: vi.fn(), save: vi.fn().mockResolvedValue(app) })
  const router = await mount(ApplicationFormView, '/applications/new')
  await fireEvent.click(screen.getByRole('button', { name: 'Registrar aplicación' }))
  await waitFor(() => expect(router.currentRoute.value.name).toBe('applications'))
  expect(screen.getByText('Aplicación registrada')).toBeInTheDocument()
})
function connectionVm() {
  const data = ref<ApplicationResource | null>(app)
  const checkVisible = ref(false)
  const disabled = computed(() => data.value?.status === 'DISABLED')
  return { data, loading: ref(false), error: ref(null), status: computed(() => ({ label: disabled.value ? 'Deshabilitada' : 'Conectada', tone: 'success' as const })), lastCheck: computed(() => '01/12 17:42, correcta'), fullLastCheck: computed(() => '01/12/2026 17:42, correcta'), checkedAt: computed(() => '01/12/2026 a las 17:42'), checkReason: computed(() => ''), disabled, checkSucceeded: computed(() => true), checkVisible, generatedToken: ref(null), generating: ref(false), hashOpen: ref(false), copied: ref(false), copyFallback: ref(false), regenerateOpen: ref(false), confirmationCode: ref(''), connected: computed(() => true), canRegenerate: computed(() => false), generatedAtText: computed(() => ''), hashInstructions: computed(() => ''), disableOpen: ref(false), load: vi.fn(), check: vi.fn(async () => { checkVisible.value = true; return true }), enable: vi.fn(), disable: vi.fn(), openRegenerate: vi.fn(), closeRegenerate: vi.fn(), generateToken: vi.fn(), copyHash: vi.fn(), clearSensitive: vi.fn() }
}
it('checks a connection and renders the result without a credential value', async () => {
  const vm = connectionVm()
  vi.mocked(useApplicationConnection).mockReturnValue(vm)
  await mount(ApplicationConnectionView, '/applications/payroll')
  expect(screen.getByText('Configurado')).toBeInTheDocument()
  await fireEvent.click(screen.getByRole('button', { name: 'Comprobar conexión' }))
  expect(vm.check).toHaveBeenCalledTimes(1)
  expect(screen.getByText('Comprobación correcta')).toBeInTheDocument()
  expect(screen.queryByText('Destino alcanzado')).toBeNull()
})
it('requires confirmation before disabling and renders disabled state and toast', async () => {
  const vm = connectionVm()
  vm.disable.mockImplementation(async () => { vm.data.value = { ...app, status: 'DISABLED' }; vm.disableOpen.value = false; return true })
  vi.mocked(useApplicationConnection).mockReturnValue(vm)
  const router = await mount(ApplicationConnectionView, '/applications/payroll')
  await fireEvent.click(screen.getByRole('button', { name: 'Deshabilitar administración' }))
  const dialog = screen.getByRole('dialog', { name: '¿Deshabilitar la administración?' })
  expect(vm.disable).not.toHaveBeenCalled()
  await fireEvent.click(within(dialog).getByRole('button', { name: 'Deshabilitar administración' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(vm.disable).toHaveBeenCalledTimes(1)
  expect(screen.getByText('Administración deshabilitada')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Comprobar y habilitar' })).toBeInTheDocument()
  const navigate = vi.spyOn(router, 'push')
  await fireEvent.click(screen.getByRole('tab', { name: 'Usuarios' }))
  expect(navigate).not.toHaveBeenCalled()
  expect(router.currentRoute.value.name).toBe('application-connection')
})
it('shows the stored last-check reason when enabling a disabled application is rejected', async () => {
  const vm = connectionVm()
  vm.data.value = { ...app, status: 'DISABLED', verified: false, lastCheck: { status: 'FAILED', reason: 'Connection check failed: INCOMPATIBLE', checkedAt: '2026-12-12T00:02:31Z', roleCardinality: 'MULTIPLE' } }
  vm.error.value = { status: 422, title: 'Unprocessable', detail: 'Connection could not be verified; administration remains disabled' } as never
  vm.checkVisible.value = true
  vm.checkReason = computed(() => 'la aplicación no admite el contrato de conexión.')
  vi.mocked(useApplicationConnection).mockReturnValue(vm)
  await mount(ApplicationConnectionView, '/applications/payroll')
  expect(screen.getByText('Motivo: la aplicación no admite el contrato de conexión.')).toBeInTheDocument()
})
it('routes context tabs by their agreed names', async () => {
  vi.mocked(useApplicationConnection).mockReturnValue(connectionVm())
  const router = await mount(ApplicationConnectionView, '/applications/payroll')
  await fireEvent.click(screen.getByRole('tab', { name: 'Usuarios' }))
  await waitFor(() => expect(router.currentRoute.value.name).toBe('application-users'))
})
