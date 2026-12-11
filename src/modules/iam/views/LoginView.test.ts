import { fireEvent, render, screen } from '@testing-library/vue'
import { computed, ref } from 'vue'
import { expect, it, vi } from 'vitest'
import { useSignIn } from '../composables/useSignIn'
import LoginView from './LoginView.vue'
vi.mock('../composables/useSignIn')
it('shows login fields and one generic alert with both invalid fields and no field hints', async () => {
 const error = ref<string | null>(null); const invalidCredentials = ref(false); const loading = ref(false)
 const submit = vi.fn(async () => { error.value = 'No pudimos iniciar sesión. Revisa tu correo y tu contraseña e inténtalo de nuevo.'; invalidCredentials.value = true })
 vi.mocked(useSignIn).mockReturnValue({ email: ref(''), password: ref(''), data: ref(null), loading, error, invalidCredentials: computed(() => invalidCredentials.value), submit })
 render(LoginView)
 expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
 await fireEvent.update(screen.getByLabelText('Correo'), 'elena@example.com')
 await fireEvent.update(screen.getByLabelText('Contraseña'), 'wrong')
 await fireEvent.submit(screen.getByRole('button', { name: 'Ingresar' }).closest('form')!)
 expect(submit).toHaveBeenCalledOnce()
 expect(screen.getAllByRole('alert')).toHaveLength(1)
 for (const label of ['Correo', 'Contraseña']) {
  expect(screen.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true')
  expect(screen.getByLabelText(label)).not.toHaveAttribute('aria-describedby')
 }
 loading.value = true
 await import('vue').then(({ nextTick }) => nextTick())
 expect(screen.getByRole('button', { name: 'Ingresar' })).toBeDisabled()
})
