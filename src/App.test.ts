import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/vue'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from './App.vue'
import { createToastPlugin } from './shared/composables/useToast'

const Page = (text: string) => ({ template: `<p>${text}</p>` })

function setup() {
  let release: (value: true | { name: string }) => void = () => {}
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/login', name: 'login', component: Page('Login page'), meta: { public: true } },
      { path: '/applications', name: 'applications', component: Page('Applications page') },
    ],
  })
  // Simulates the auth guard waiting for GET /profiles/me.
  router.beforeEach(to => (to.meta.public ? true : new Promise(resolve => { release = resolve })))
  render(App, { global: { plugins: [createPinia(), router, createToastPlugin()] } })
  return { router, release: (value: true | { name: string }) => release(value) }
}

describe('App initial navigation', () => {
  it('renders neither the shell nor a page while the first navigation is pending', async () => {
    const { router } = setup()
    void router.push('/applications')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(screen.queryByRole('navigation', { name: 'Navegación principal' })).toBeNull()
    expect(screen.queryByText('Applications page')).toBeNull()
  })

  it('goes straight to the login page without showing the shell when the session is missing', async () => {
    const { router, release } = setup()
    const navigation = router.push('/applications')
    await new Promise(resolve => setTimeout(resolve, 0))
    release({ name: 'login' })
    await navigation
    expect(await screen.findByText('Login page')).toBeTruthy()
    expect(screen.queryByRole('navigation', { name: 'Navegación principal' })).toBeNull()
  })

  it('shows the shell with the page once an authenticated navigation resolves', async () => {
    const { router, release } = setup()
    const navigation = router.push('/applications')
    await new Promise(resolve => setTimeout(resolve, 0))
    release(true)
    await navigation
    expect(await screen.findByText('Applications page')).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Navegación principal' })).toBeTruthy()
  })
})
