import { flushPromises } from '@vue/test-utils'
import { fireEvent, render, screen } from '@testing-library/vue'
import { beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createToastPlugin } from '@/shared/composables/useToast'
import { consoleService } from '../services/consoleService'
import ApplicationConsoleView from './ApplicationConsoleView.vue'
vi.mock('../services/consoleService', () => ({ consoleService: { getApplication: vi.fn(), getCatalog: vi.fn(), getMetric: vi.fn(), listResource: vi.fn(), execute: vi.fn() } }))
const app = { id: 'app', name: 'GQWallet', code: 'gqwallet', baseUrl: 'https://x.test', connectorType: 'STANDARD', readTimeout: 'PT3S', writeTimeout: 'PT5S', status: 'ENABLED', verified: true, lastCheck: null }
const banks = { id: 'banks', title: 'Bancos', subtitle: null, searchable: true, columns: [{ id: 'name', label: 'Nombre', type: 'TEXT' as const }], actions: [
  { id: 'create', title: 'Agregar banco', scope: 'COLLECTION' as const, danger: false, confirmation: null, fields: [{ id: 'name', label: 'Nombre del banco', type: 'TEXT' as const, required: true, options: [] }] }] }
async function mount() {
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/applications/:applicationId/console', name: 'application-console', component: ApplicationConsoleView },
    { path: '/applications/:applicationId', name: 'application-connection', component: { template: '<div />' } },
    { path: '/applications/:applicationId/users', name: 'application-users', component: { template: '<div />' } },
    { path: '/applications/:applicationId/roles', name: 'application-roles', component: { template: '<div />' } },
  ] })
  await router.push('/applications/app/console'); await router.isReady()
  render(ApplicationConsoleView, { global: { plugins: [router, createToastPlugin()] } })
  await flushPromises()
  return router
}
beforeEach(() => { vi.resetAllMocks(); vi.mocked(consoleService.getApplication).mockResolvedValue(app) })
it('shows declared metrics and resources and runs a collection action', async () => {
  vi.mocked(consoleService.getCatalog).mockResolvedValue({ available: true, metrics: [{ id: 'users.registered', title: 'Usuarios registrados', subtitle: 'Total', section: 'Usuarios', widget: 'KPI', unit: 'COUNT', currency: null, period: false }], resources: [banks] })
  vi.mocked(consoleService.getMetric).mockResolvedValue({ metricId: 'users.registered', widget: 'KPI', unit: 'COUNT', currency: null, value: 42 })
  vi.mocked(consoleService.listResource).mockResolvedValue({ content: [{ id: 'b1', values: { name: 'BCP' } }], page: 0, size: 10, totalElements: 1, totalPages: 1 })
  vi.mocked(consoleService.execute).mockResolvedValue({ status: 'CONFIRMED', message: 'Banco agregado', fieldErrors: {} })
  await mount()
  expect(screen.getByRole('tab', { name: 'Consola' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.getByTestId('kpi-value')).toHaveTextContent('42')
  expect(screen.getByText('BCP')).toBeInTheDocument()
  await fireEvent.click(screen.getByRole('button', { name: 'Agregar banco' }))
  await fireEvent.update(screen.getByLabelText('Nombre del banco'), 'Interbank')
  const buttons = screen.getAllByRole('button', { name: 'Agregar banco' })
  await fireEvent.click(buttons[buttons.length - 1]!)
  await flushPromises()
  expect(consoleService.execute).toHaveBeenCalledWith('app', 'banks', 'create', null, { name: 'Interbank' }, expect.any(String))
  expect(consoleService.listResource).toHaveBeenCalledTimes(2)
})
it('explains when the application does not publish a console', async () => {
  vi.mocked(consoleService.getCatalog).mockResolvedValue({ available: false, metrics: [], resources: [] })
  await mount()
  expect(screen.getByText('GQWallet no publica una consola administrativa')).toBeInTheDocument()
  expect(consoleService.getMetric).not.toHaveBeenCalled()
})
it('navigates to the other application tabs', async () => {
  vi.mocked(consoleService.getCatalog).mockResolvedValue({ available: false, metrics: [], resources: [] })
  const router = await mount()
  await fireEvent.click(screen.getByRole('tab', { name: 'Roles' })); await flushPromises()
  expect(router.currentRoute.value.name).toBe('application-roles')
})
it('does not query a disabled application console', async () => {
  vi.mocked(consoleService.getApplication).mockResolvedValue({ ...app, status: 'DISABLED' })
  await mount()
  expect(screen.getByText('Administración deshabilitada')).toBeInTheDocument()
  expect(consoleService.getCatalog).not.toHaveBeenCalled()
})
