import { fireEvent, render, screen } from '@testing-library/vue'
import { computed, nextTick, ref } from 'vue'
import { expect, it, vi } from 'vitest'
import { useProfile } from '../composables/useProfile'
import ProfileEditView from './ProfileEditView.vue'
vi.mock('../composables/useProfile')
it('edits separate names, displays validation and selects an ISO country without a clear action', async () => {
 const fieldErrors = ref<Record<string, string>>({}); const error = ref<string | null>(null); const selectorOpen = ref(false); const countryCode = ref('PE')
 const save = vi.fn(async () => { fieldErrors.value = { firstName: 'Usa como máximo 150 caracteres.' }; error.value = 'No se guardaron cambios. Corrige los datos para continuar.' })
 vi.mocked(useProfile).mockReturnValue({ data: ref({ holderId: 'u', firstName: 'Elena', lastName: 'Morales', countryCode: 'PE', roles: ['ADMINISTRATOR'] }), fullName: computed(() => 'Elena Morales'), countryName: computed(() => 'Perú'), firstName: ref('Elena'), lastName: ref('Morales'), countryCode, selectedCountry: computed(() => countryCode.value === 'CL' ? 'Chile' : 'Perú'), roleLabel: computed(() => 'Administrador de plataforma'), loading: ref(false), saving: ref(false), error, fieldErrors, selectorOpen, load: vi.fn(async () => {}), save, selectCountry: (code: string) => { countryCode.value = code; selectorOpen.value = false } })
 render(ProfileEditView, { global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } } })
 expect(screen.getByLabelText('Nombres')).toHaveValue('Elena')
 expect(screen.getByLabelText('Apellidos')).toHaveValue('Morales')
 await fireEvent.click(screen.getByRole('button', { name: 'País Perú' }))
 expect(screen.getByRole('dialog')).toBeInTheDocument()
 expect(screen.queryByRole('button', { name: 'Sin indicar' })).toBeNull()
 await fireEvent.update(screen.getByLabelText('Buscar país'), 'Chile')
 await fireEvent.click(screen.getByRole('button', { name: 'Chile' }))
 expect(countryCode.value).toBe('CL')
 expect(screen.queryByRole('dialog')).toBeNull()
 await fireEvent.submit(screen.getByRole('button', { name: 'Guardar cambios' }).closest('form')!)
 await nextTick()
 expect(screen.getByLabelText('Nombres')).toHaveAttribute('aria-invalid', 'true')
 expect(screen.getByText('Usa como máximo 150 caracteres.')).toBeInTheDocument()
})
