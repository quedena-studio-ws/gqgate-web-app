import { beforeEach, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { iamService } from '../services/iamService'
import { profilesService } from '@/modules/profiles/services/profilesService'
import { resetCsrf } from '@/shared/http/httpClient'
import { useSessionStore } from '@/stores/session'
import { useSignIn } from './useSignIn'
const { push, route } = vi.hoisted(() => ({ push: vi.fn(), route: { query: { redirect: '/profile/edit' } } }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push }), useRoute: () => route }))
vi.mock('../services/iamService', () => ({ iamService: { signIn: vi.fn(), signOut: vi.fn() } }))
vi.mock('@/modules/profiles/services/profilesService', () => ({ profilesService: { getMe: vi.fn() } }))
vi.mock('@/shared/http/httpClient', async original => ({ ...await original<typeof import('@/shared/http/httpClient')>(), resetCsrf: vi.fn() }))
beforeEach(() => { vi.clearAllMocks(); setActivePinia(createPinia()) })
it('uses one generic 401 message without field hints or session changes', async () => {
  vi.mocked(iamService.signIn).mockRejectedValue({ status: 401, detail: 'Private account detail' })
  const vm = useSignIn()
  vm.email.value = 'elena@example.com'; vm.password.value = 'wrong'
  await vm.submit()
  expect(vm.error.value).toBe('No pudimos iniciar sesión. Revisa tu correo y tu contraseña e inténtalo de nuevo.')
  expect(vm.invalidCredentials.value).toBe(true)
  expect(resetCsrf).not.toHaveBeenCalled()
  expect(profilesService.getMe).not.toHaveBeenCalled()
  expect(push).not.toHaveBeenCalled()
  expect(vm.loading.value).toBe(false)
})
it('resets CSRF before loading session and returns to the requested route', async () => {
  vi.mocked(iamService.signIn).mockResolvedValue({ id: 'u', email: 'elena@example.com', roles: [] })
  vi.mocked(profilesService.getMe).mockImplementation(async () => {
    expect(resetCsrf).toHaveBeenCalled()
    return { holderId: 'u', firstName: 'Elena', lastName: 'Morales', countryCode: 'PE', roles: [] }
  })
  const vm = useSignIn(); await vm.submit()
  expect(useSessionStore().profile?.firstName).toBe('Elena')
  expect(push).toHaveBeenCalledWith('/profile/edit')
})
it('preserves existing sign-out clearing session and resetting CSRF', async () => {
  const store = useSessionStore()
  store.profile = { holderId: 'u', firstName: 'Elena', lastName: 'Morales', countryCode: 'PE', roles: [] }
  vi.mocked(iamService.signOut).mockResolvedValue()
  expect(await store.signOut()).toBe(true)
  expect(store.profile).toBeNull()
  expect(resetCsrf).toHaveBeenCalledOnce()
})
it('defaults to applications and refuses external return targets', async () => {
  route.query.redirect = '//example.com'
  vi.mocked(iamService.signIn).mockResolvedValue({ id: 'u', email: 'e@example.com', roles: [] })
  vi.mocked(profilesService.getMe).mockResolvedValue({ holderId: 'u', firstName: null, lastName: null, countryCode: 'PE', roles: [] })
  await useSignIn().submit()
  expect(push).toHaveBeenCalledWith({ name: 'applications' })
})
