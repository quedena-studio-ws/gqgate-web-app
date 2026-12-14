import { cleanup, fireEvent, render, screen } from '@testing-library/vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { computed, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import ApplicationDirectoryView from './ApplicationDirectoryView.vue'
import UserAssignmentsView from './UserAssignmentsView.vue'
import AccessChangeView from './AccessChangeView.vue'
import { useDirectory } from '../composables/useDirectory'
import { useUserAssignments } from '../composables/useUserAssignments'
import { useAccessChange } from '../composables/useAccessChange'
import type { AccessChangeResource, ApplicationResource, RemoteRole } from '../types/Assignment'
vi.mock('../composables/useDirectory')
vi.mock('../composables/useUserAssignments')
vi.mock('../composables/useAccessChange')
const app: ApplicationResource = { id: 'app', name: 'Portal Nómina', code: 'app_nomina_prod', baseUrl: 'https://example.test', connectorType: 'STANDARD', readTimeout: 'PT5S', writeTimeout: 'PT5S', status: 'ENABLED', verified: true, lastCheck: null }
const role: RemoteRole = { id: 'operator', name: 'Operador', description: 'Description', permissions: [] }
const operation: AccessChangeResource = { id: 'op', applicationId: 'app', userId: 'u', roleId: 'operator', action: 'ASSIGN', actorId: 'actor', status: 'UNCERTAIN', reason: null, createdAt: '2026-12-02T10:00:00Z', updatedAt: '2026-12-02T10:01:00Z', verification: null, observedAt: null, unresolved: true, confirmed: false, note: null }
async function routerAt(path: string) {
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/applications/:applicationId/users', name: 'application-users', component: ApplicationDirectoryView },
    { path: '/applications/:applicationId/roles', name: 'application-roles', component: ApplicationDirectoryView },
    { path: '/applications/:applicationId/users/:userId', name: 'user-assignments', component: UserAssignmentsView },
    { path: '/access-changes/:changeId', name: 'access-change', component: AccessChangeView },
    { path: '/applications/:applicationId', name: 'application-connection', component: { template: '<div />' } },
  ] })
  await router.push(path); await router.isReady(); return router
}
function directory(): ReturnType<typeof useDirectory> {
  return { users: computed(() => [{ id: 'u', displayName: 'Lucía', email: 'l@example.test', initials: 'L' }]), range: computed(() => 'Mostrando 1–1 de 14 usuarios'), application: ref(app), data: ref({ content: [{ id: 'u', displayName: 'Lucía', email: 'l@example.test' }], page: 0, size: 8, totalElements: 14, totalPages: 2 }), roles: ref([role]), loading: ref(false), error: ref(null), query: ref(''), page: ref(0), status: computed(() => 'Conectada'), load: vi.fn(), setPage: vi.fn() }
}
function assignments() {
  const vm: ReturnType<typeof useUserAssignments> = {
    application: ref(app), data: ref({ id: 'u', displayName: 'Lucía', email: 'l@example.test' }), currentRoles: ref([role]), rolesUnavailable: ref(false), catalog: ref([role]), selectedRole: ref('operator'), availableRoles: computed(() => [role]), singleRole: computed(() => false), loading: ref(false), sending: ref(false), error: ref(null), latest: ref(null), replayed: ref(false), modal: ref(false), selector: ref(false), intent: ref(null), modalTitle: computed(() => 'Asignar operator'), load: vi.fn(), refreshRoles: vi.fn(), prepare: vi.fn(), close: vi.fn(), dismissResult: vi.fn(), submit: vi.fn(),
  }
  vm.prepare = vi.fn(() => { vm.intent.value = { payload: { applicationId: 'app', userId: 'u', roleId: 'operator', action: 'ASSIGN' }, key: 'intent' }; vm.modal.value = true })
  return vm
}
beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)
it('binds search, renders pagination, and exposes the disabled role-filter explanation', async () => {
  const vm = directory(); vi.mocked(useDirectory).mockReturnValue(vm)
  render(ApplicationDirectoryView, { global: { plugins: [await routerAt('/applications/app/users')] } })
  await fireEvent.update(screen.getByRole('textbox', { name: 'Buscar usuarios' }), 'Lucía')
  expect(vm.query.value).toBe('Lucía'); expect(screen.getByText('Página 1 de 2')).toBeInTheDocument()
  await fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' })); expect(vm.setPage).toHaveBeenCalledWith(1)
  expect(screen.getByRole('button', { name: /Todos los roles/ })).toBeDisabled()
  expect(screen.getByText('Filtrar por rol aún no está disponible')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Ver asignaciones/ })).toHaveAttribute('href', '/applications/app/users/u?email=l@example.test')
})
it('opens assignment confirmation and sends only after confirmation', async () => {
  const vm = assignments(); vm.selectedRole.value = ''; vi.mocked(useUserAssignments).mockReturnValue(vm)
  render(UserAssignmentsView, { global: { plugins: [await routerAt('/applications/app/users/u')] } })
  expect(screen.getByText('Portal Nómina: Asignaciones')).toBeInTheDocument()
  expect(screen.getByText('l@example.test, u')).toBeInTheDocument()
  expect(screen.getByText('Roles actuales')).toHaveTextContent(/^Roles actuales \(1\)$/)
  expect(screen.getByRole('button', { name: 'Asignar rol' })).toBeDisabled()
  await fireEvent.click(screen.getByRole('button', { name: 'Rol disponible' }))
  expect(screen.getByRole('dialog', { name: 'Rol disponible' })).toBeInTheDocument()
  await fireEvent.click(screen.getByRole('button', { name: 'operator' }))
  expect(vm.selectedRole.value).toBe('operator')
  await fireEvent.click(screen.getByRole('button', { name: 'Asignar rol' }))
  expect(screen.getByRole('dialog', { name: 'Asignar operator' })).toBeInTheDocument(); expect(vm.submit).not.toHaveBeenCalled()
  await fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' })); expect(vm.submit).toHaveBeenCalledOnce()
})
it.each([409, 422])('renders rejected/conflict %i without hiding current roles', async status => {
  const vm = assignments(); vm.error.value = { status, title: 'Problem', detail: 'Backend reason' }; vm.intent.value = { payload: { applicationId: 'app', userId: 'u', roleId: 'operator', action: 'ASSIGN' }, key: 'intent' }
  vi.mocked(useUserAssignments).mockReturnValue(vm)
  render(UserAssignmentsView, { global: { plugins: [await routerAt('/applications/app/users/u')] } })
  expect(screen.getByRole('alert')).toHaveTextContent('Backend reason'); expect(screen.getByText('Operador')).toBeInTheDocument()
  expect(vm.submit).not.toHaveBeenCalled()
})
it('links pending changes to operation tracking', async () => {
  const vm = assignments(); vm.latest.value = operation; vi.mocked(useUserAssignments).mockReturnValue(vm)
  render(UserAssignmentsView, { global: { plugins: [await routerAt('/applications/app/users/u')] } })
  expect(screen.getByRole('link', { name: /Ver operación/ })).toHaveAttribute('href', '/access-changes/op')
  expect(screen.getByText('Por confirmar')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Asignar rol: operator' })).toBeInTheDocument()
})
it('reconciles via its explicit action and states that it never resends', async () => {
  const reconcile = vi.fn()
  vi.mocked(useAccessChange).mockReturnValue({ data: ref(operation), application: ref(app), user: ref(null), actorLabel: computed(() => 'actor'), loading: ref(false), verifying: ref(false), error: ref(null), status: computed(() => 'Por confirmar'), load: vi.fn(), reconcile })
  render(AccessChangeView, { global: { plugins: [await routerAt('/access-changes/op')] } })
  expect(screen.getByText(/No vuelve a enviar la solicitud/)).toBeInTheDocument()
  await fireEvent.click(screen.getByRole('button', { name: 'Verificar estado actual' })); expect(reconcile).toHaveBeenCalledOnce()
})
