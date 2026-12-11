import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import TopNav from './TopNav.vue'

const Empty = { template: '<div />' }

async function renderAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/applications', component: Empty },
      { path: '/applications/:applicationId/users/:userId', component: Empty },
      { path: '/access-changes/:changeId', component: Empty },
      { path: '/audit', component: Empty },
    ],
  })
  await router.push(path)
  await router.isReady()
  render(TopNav, { props: { name: 'Elena Morales', initials: 'EM' }, global: { plugins: [router] } })
}

describe('TopNav', () => {
  it.each(['/applications/app-1/users/usr-1', '/access-changes/op-1'])(
    'keeps Aplicaciones active on nested route %s',
    async path => {
      await renderAt(path)
      expect(screen.getByRole('link', { name: 'Aplicaciones' }).getAttribute('aria-current')).toBe('page')
      expect(screen.getByRole('link', { name: 'Auditoría' }).getAttribute('aria-current')).toBeNull()
    },
  )

  it('marks Auditoría active on the audit route', async () => {
    await renderAt('/audit')
    expect(screen.getByRole('link', { name: 'Auditoría' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Aplicaciones' }).getAttribute('aria-current')).toBeNull()
  })
})
