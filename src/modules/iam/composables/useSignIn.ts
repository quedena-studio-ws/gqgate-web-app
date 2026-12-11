import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSessionStore } from '@/stores/session'
import { resetCsrf, toApiError } from '@/shared/http/httpClient'
import { iamService } from '../services/iamService'
import type { UserResource } from '../types/User'
export function useSignIn() {
 const email = ref('')
 const password = ref('')
 const data = ref<UserResource | null>(null)
 const loading = ref(false)
 const error = ref<string | null>(null)
 const status = ref(0)
 const invalidCredentials = computed(() => status.value === 401)
 const session = useSessionStore()
 const route = useRoute()
 const router = useRouter()
 async function submit() {
  if (loading.value) return
  loading.value = true; error.value = null; status.value = 0
  try {
   data.value = await iamService.signIn({ email: email.value, password: password.value })
   resetCsrf()
   await session.load(true)
   if (!session.profile) { error.value = 'No pudimos cargar tu sesión. Inténtalo de nuevo.'; return }
   const redirect = route.query.redirect
   await router.push(typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//') && !redirect.includes('\\') && !redirect.startsWith('/login') ? redirect : { name: 'applications' })
  } catch (cause) {
   const problem = toApiError(cause)
   status.value = problem.status
   error.value = problem.status === 401 ? 'No pudimos iniciar sesión. Revisa tu correo y tu contraseña e inténtalo de nuevo.' : 'No pudimos iniciar sesión. Inténtalo de nuevo.'
  } finally { loading.value = false }
 }
 return { email, password, data, loading, error, invalidCredentials, submit }
}
