import { fireEvent, render, screen, cleanup } from '@testing-library/vue'
import { afterEach, expect, it, vi } from 'vitest'
import { computed, ref } from 'vue'
import AuditView from './AuditView.vue'
import { useAudit } from '../composables/useAudit'
vi.mock('../composables/useAudit')
afterEach(cleanup)
function setup(empty = false) {
  const filters = ref({ from: '', to: '', actorId: '', applicationId: '', action: '', result: '' })
  const vm = {
    filters: computed(() => filters.value), page: computed(() => 0), size: computed(() => 8),
    rows: computed(() => empty ? [] : [{ id: '1', title: 'Retirar revisor_nomina a usr_9481a', subtitle: 'elena, Portal Nómina, usr_9481a', time: '02/12/2026 11:55', actor: 'elena', initials: 'EL', result: 'Confirmada', tone: 'success' as const, correlationId: 'op_7423f', changeId: 'op_7423f' }]),
    totalElements: ref(empty ? 0 : 18), totalPages: ref(empty ? 0 : 3), loading: ref(false), error: ref<string | null>(null),
    optionsError: ref<string | null>(null), dateLabel: computed(() => 'Últimos 7 días'),
    actorOptions: computed(() => [{ value: '', label: 'Todos' }, { value: 'elena', label: 'elena' }]),
    applicationOptions: computed(() => [{ value: '', label: 'Todas' }, { value: 'app', label: 'Portal Nómina' }]),
    initialize: vi.fn(), load: vi.fn(), loadOptions: vi.fn(), applyFilter: vi.fn(), applyRange: vi.fn(), clearFilters: vi.fn(), setPage: vi.fn(),
  }
  vi.mocked(useAudit).mockReturnValue(vm)
  render(AuditView, { global: { mocks: { $router: { hasRoute: () => true } }, stubs: { RouterLink: { props: ['to'], template: '<a :href="\'/access-changes/\' + to.params.changeId"><slot /></a>' } } } })
  return vm
}
it('renders audit rows, correlation links and page counts', () => {
  setup()
  expect(screen.getByText('Retirar revisor_nomina a usr_9481a')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /op_7423f/ })).toHaveAttribute('href', '/access-changes/op_7423f')
  expect(screen.getByText('Página 1 de 3')).toBeInTheDocument()
  expect(screen.getByText('Confirmada')).toBeInTheDocument()
})
it('offers token generation filters instead of the obsolete credential action', async () => {
  const vm = setup()
  await fireEvent.click(screen.getByRole('button', { name: /Tipo de operación/ }))
  expect(screen.queryByRole('button', { name: 'Reemplazar credencial' })).toBeNull()
  await fireEvent.click(screen.getByRole('button', { name: 'Token generado' }))
  expect(vm.applyFilter).toHaveBeenCalledWith('action', 'APPLICATION_TOKEN_GENERATED')
  await fireEvent.click(screen.getByRole('button', { name: /Tipo de operación/ }))
  await fireEvent.click(screen.getByRole('button', { name: 'Token regenerado' }))
  expect(vm.applyFilter).toHaveBeenCalledWith('action', 'APPLICATION_TOKEN_REGENERATED')
})
it('applies a selector and clears an empty result', async () => {
  const vm = setup(true)
  expect(screen.getByText('No hay eventos en este periodo')).toBeInTheDocument()
  await fireEvent.click(screen.getByRole('button', { name: /Aplicación/ }))
  await fireEvent.click(screen.getByRole('button', { name: 'Portal Nómina' }))
  expect(vm.applyFilter).toHaveBeenCalledWith('applicationId', 'app')
  await fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
  expect(vm.clearFilters).toHaveBeenCalledOnce()
})
