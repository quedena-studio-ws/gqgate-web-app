import { expect, it } from 'vitest'
import { render, screen } from '@testing-library/vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import GAppContextHeader from './GAppContextHeader.vue'

it('preserves the default check label and active tab when no check slot is supplied', async () => {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/applications', component: { template: '<p />' } }] })
  await router.push('/applications')
  render(GAppContextHeader, { props: { name: 'Payroll', code: 'payroll', status: 'Conectada', tone: 'success', lastCheck: '13/12 18:05, correcta', tab: 'connection' }, global: { plugins: [router] } })
  expect(screen.getByText('Última comprobación 13/12 18:05, correcta')).toBeInTheDocument()
  expect(screen.getByRole('tab', { name: 'Conexión' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.getByText('Conectada')).toBeInTheDocument()
})
