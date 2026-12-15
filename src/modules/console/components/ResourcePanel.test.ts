import { flushPromises } from '@vue/test-utils'
import { fireEvent, render, screen, within } from '@testing-library/vue'
import { beforeEach, expect, it, vi } from 'vitest'
import { createToastPlugin } from '@/shared/composables/useToast'
import { consoleService } from '../services/consoleService'
import type { ConsoleAction, ConsoleResource } from '../types/Console'
import ResourcePanel from './ResourcePanel.vue'

vi.mock('../services/consoleService', () => ({ consoleService: { listResource: vi.fn(), execute: vi.fn() } }))
const baseAction: ConsoleAction = { id: 'enable', title: 'Activar', scope: 'ITEM', danger: false, confirmation: null, fields: [] }
const resource: ConsoleResource = {
  id: 'banks', title: 'Bancos', subtitle: null, searchable: false,
  columns: [{ id: 'name', label: 'Nombre', type: 'TEXT' }, { id: 'status', label: 'Estado', type: 'STATUS' }],
  actions: [
    { ...baseAction, availableWhen: { column: 'status', values: ['Inactivo'] } },
    { ...baseAction, id: 'disable', title: 'Desactivar', availableWhen: { column: 'status', values: ['Activo'] } },
  ],
}
beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(consoleService.listResource).mockResolvedValue({
    content: [
      { id: 'b1', values: { name: 'BCP', status: 'Activo' } },
      { id: 'b2', values: { name: 'Interbank', status: 'Inactivo' } },
      { id: 'b3', values: { name: 'Otro', status: 'Pendiente' } },
    ], page: 0, size: 10, totalElements: 3, totalPages: 1,
  })
})
async function mount(actions = resource.actions) {
  render(ResourcePanel, { props: { applicationId: 'app', resource: { ...resource, actions } }, global: { plugins: [createToastPlugin()] } })
  await flushPromises()
}
it('offers only the action matching each row status and leaves an empty action cell otherwise', async () => {
  await mount()
  const rows = screen.getAllByRole('row').slice(1)
  expect(within(rows[0]!).getByRole('button', { name: 'Desactivar: BCP' })).toHaveTextContent('Desactivar')
  expect(within(rows[0]!).queryByRole('button', { name: 'Activar: BCP' })).not.toBeInTheDocument()
  expect(within(rows[1]!).getByRole('button', { name: 'Activar: Interbank' })).toHaveTextContent('Activar')
  expect(within(rows[1]!).queryByRole('button', { name: 'Desactivar: Interbank' })).not.toBeInTheDocument()
  expect(screen.getByRole('columnheader', { name: 'Acciones' })).toBeInTheDocument()
  expect(within(rows[2]!).queryByRole('button')).not.toBeInTheDocument()
  expect(within(rows[2]!).getAllByRole('cell')).toHaveLength(3)
  expect(within(rows[2]!).getAllByRole('cell')[2]).toBeEmptyDOMElement()
  expect(consoleService.execute).not.toHaveBeenCalled()
})
it('keeps the action column when every row is filtered out', async () => {
  await mount([{ ...baseAction, availableWhen: { column: 'status', values: [] } }])
  expect(screen.getByRole('columnheader', { name: 'Acciones' })).toBeInTheDocument()
  for (const row of screen.getAllByRole('row').slice(1)) {
    expect(within(row).getAllByRole('cell')[2]).toBeEmptyDOMElement()
  }
})
it('preserves unrestricted item actions, their labels and row-specific execution', async () => {
  await mount([baseAction, { ...baseAction, id: 'inspect', title: 'Revisar', availableWhen: null }])
  for (const name of ['BCP', 'Interbank', 'Otro']) {
    expect(screen.getByRole('button', { name: `Activar: ${name}` })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: `Revisar: ${name}` })).toBeInTheDocument()
  }
  vi.mocked(consoleService.execute).mockResolvedValue({ status: 'CONFIRMED', message: 'Activado', fieldErrors: {} })
  await fireEvent.click(screen.getByRole('button', { name: 'Activar: BCP' }))
  await fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Activar' }))
  await flushPromises()
  expect(consoleService.execute).toHaveBeenCalledWith('app', 'banks', 'enable', 'b1', {}, expect.any(String))
  expect(consoleService.listResource).toHaveBeenCalledTimes(2)
})
it('omits the action column without ITEM actions and keeps collection actions', async () => {
  await mount([{ ...baseAction, scope: 'COLLECTION', title: 'Agregar banco' }])
  expect(screen.queryByRole('columnheader', { name: 'Acciones' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Agregar banco' })).toBeInTheDocument()
  expect(screen.getAllByRole('columnheader')).toHaveLength(2)
})
