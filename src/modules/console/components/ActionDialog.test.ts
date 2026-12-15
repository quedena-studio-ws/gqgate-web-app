import { fireEvent, render, screen } from '@testing-library/vue'
import { expect, it } from 'vitest'
import ActionDialog from './ActionDialog.vue'
import type { ConsoleAction } from '../types/Console'
const create: ConsoleAction = { id: 'create', title: 'Agregar banco', scope: 'COLLECTION', danger: false, confirmation: null, fields: [
  { id: 'name', label: 'Nombre', type: 'TEXT', required: true, options: [] },
  { id: 'kind', label: 'Tipo', type: 'ENUM', required: true, options: ['BANK', 'WALLET'] },
  { id: 'since', label: 'Desde', type: 'DATE', required: false, options: [] },
] }
const remove: ConsoleAction = { id: 'deactivate', title: 'Desactivar', scope: 'ITEM', danger: true, confirmation: 'El banco dejará de ofrecerse', fields: [] }
const props = (action: ConsoleAction) => ({ action, subject: null, sending: false, outcome: null, requestError: null })
it('blocks submission until required fields are complete and sends typed values', async () => {
  const { emitted } = render(ActionDialog, { props: props(create) })
  await fireEvent.click(screen.getByRole('button', { name: 'Agregar banco' }))
  expect(screen.getAllByText('Este campo es obligatorio')).toHaveLength(2)
  expect(emitted().submit).toBeUndefined()
  await fireEvent.update(screen.getByLabelText('Nombre'), ' BCP ')
  await fireEvent.update(screen.getByLabelText('Tipo'), 'BANK')
  await fireEvent.click(screen.getByRole('button', { name: 'Agregar banco' }))
  expect(emitted().submit).toEqual([[{ name: 'BCP', kind: 'BANK' }]])
})
it('asks for confirmation before a dangerous action and cancelling sends nothing', async () => {
  const { emitted } = render(ActionDialog, { props: props(remove) })
  await fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }))
  expect(screen.getByText('El banco dejará de ofrecerse')).toBeInTheDocument()
  expect(emitted().submit).toBeUndefined()
  await fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
  expect(screen.queryByText('El banco dejará de ofrecerse')).not.toBeInTheDocument()
  await fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }))
  await fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
  expect(emitted().submit).toEqual([[{}]])
})
it('shows application field errors and uncertain outcomes without offering a resend', async () => {
  const { rerender } = render(ActionDialog, { props: { ...props(create), outcome: { status: 'REJECTED', message: 'Datos inválidos', fieldErrors: { name: 'Ya existe un banco con ese nombre' } } } })
  expect(screen.getByText('Ya existe un banco con ese nombre')).toBeInTheDocument()
  await rerender({ ...props(create), outcome: { status: 'UNCERTAIN', message: 'Revisa el recurso antes de repetir', fieldErrors: {} } })
  expect(screen.getByText('Revisa el recurso antes de repetir')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Agregar banco' })).not.toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: 'Cerrar' })).toHaveLength(2)
})
