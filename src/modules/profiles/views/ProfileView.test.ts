import { render, screen } from '@testing-library/vue'
import { computed, ref } from 'vue'
import { expect, it, vi } from 'vitest'
import { useProfile } from '../composables/useProfile'
import ProfileView from './ProfileView.vue'
vi.mock('../composables/useProfile')
it('shows profile data, missing country, loading and recoverable error without invented email', async () => {
 const loading = ref(false); const error = ref<string | null>(null)
 const countryName = ref('Perú')
 const load = vi.fn()
 vi.mocked(useProfile).mockReturnValue({ data: ref({ holderId: 'u' }), fullName: ref('Elena Morales'), countryName, roleLabel: computed(() => 'Administrador de plataforma'), loading, error, load } as unknown as ReturnType<typeof useProfile>)
 render(ProfileView, { global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } } })
 expect(load).toHaveBeenCalledOnce()
 expect(screen.getByText('Elena Morales')).toBeInTheDocument()
 expect(screen.getByText('Perú')).toBeInTheDocument()
 expect(screen.queryByText('Correo')).toBeNull()
 countryName.value = 'Sin indicar'
 await import('vue').then(({ nextTick }) => nextTick())
 expect(screen.getByText('Sin indicar')).toBeInTheDocument()
 loading.value = true
 await import('vue').then(({ nextTick }) => nextTick())
 expect(screen.getByText('Cargando perfil…')).toBeInTheDocument()
 loading.value = false; error.value = 'No se pudo cargar'
 await import('vue').then(({ nextTick }) => nextTick())
 expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar')
})
