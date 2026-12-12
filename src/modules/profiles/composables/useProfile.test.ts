import { beforeEach, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { profilesService } from '../services/profilesService'
import { useProfile } from './useProfile'
import { useSessionStore } from '@/stores/session'
const { push, show } = vi.hoisted(() => ({ push: vi.fn(), show: vi.fn() }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/shared/composables/useToast', () => ({ useToast: () => ({ show }) }))
vi.mock('../services/profilesService', () => ({ profilesService: { getMe: vi.fn(), replaceMe: vi.fn() } }))
const resource = { holderId: 'u', firstName: 'Elena', lastName: 'Morales', countryCode: 'PE', roles: ['ADMINISTRATOR'] }
beforeEach(() => { vi.clearAllMocks(); setActivePinia(createPinia()); vi.mocked(profilesService.getMe).mockResolvedValue(resource) })
it('loads names separately and formats country and platform role', async () => {
  const vm = useProfile(); await vm.load()
  expect(vm.firstName.value).toBe('Elena'); expect(vm.lastName.value).toBe('Morales')
  expect(vm.countryName.value).toBe('Perú')
  expect(vm.roleLabel.value).toBe('Administrador de plataforma')
})
it('maps field validation without changing stored session or navigating', async () => {
  const vm = useProfile(); await vm.load(); useSessionStore().profile = resource
  vi.mocked(profilesService.replaceMe).mockRejectedValue({ status: 400, detail: 'Invalid', fieldErrors: { firstName: 'Usa como máximo 150 caracteres.', countryCode: 'País inválido' } })
  await vm.save()
  expect(vm.fieldErrors.value).toEqual({ firstName: 'Usa como máximo 150 caracteres.', countryCode: 'País inválido' })
  expect(useSessionStore().profile).toEqual(resource)
  expect(push).not.toHaveBeenCalled(); expect(show).not.toHaveBeenCalled()
})
it('renders detail-only ProblemDetail without inventing field errors', async () => {
  const vm = useProfile(); await vm.load()
  vi.mocked(profilesService.replaceMe).mockRejectedValue({ status: 400, detail: 'Name must not exceed 150 characters' })
  await vm.save()
  expect(vm.error.value).toBe('Name must not exceed 150 characters')
  expect(vm.fieldErrors.value).toEqual({})
})
it('saves exact separate fields, updates the existing session and notifies', async () => {
  const vm = useProfile(); await vm.load()
  vi.mocked(profilesService.replaceMe).mockResolvedValue(resource)
  await vm.save()
  expect(profilesService.replaceMe).toHaveBeenCalledWith({ firstName: 'Elena', lastName: 'Morales', countryCode: 'PE' })
  expect(useSessionStore().profile).toEqual(resource)
  expect(useSessionStore().loaded).toBe(true)
  expect(profilesService.getMe).toHaveBeenCalledTimes(2)
  expect(show).toHaveBeenCalledWith('Perfil actualizado', 'success', 'Tus datos se guardaron.')
  expect(push).toHaveBeenCalledWith({ name: 'profile' })
})
it('rejects a missing country locally without sending a mutation', async () => {
  const vm = useProfile(); await vm.load(); vm.countryCode.value = ''
  await vm.save()
  expect(profilesService.replaceMe).not.toHaveBeenCalled()
  expect(vm.fieldErrors.value.countryCode).toBe('Selecciona un país.')
})
