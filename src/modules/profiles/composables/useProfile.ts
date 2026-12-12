import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '@/stores/session'
import { useToast } from '@/shared/composables/useToast'
import { toApiError } from '@/shared/http/httpClient'
import { profilesService } from '../services/profilesService'
import type { ProfileResource } from '../types/Profile'
import { countryLabel } from '../types/countries'
export function useProfile() {
 const data = ref<ProfileResource | null>(null)
 const firstName = ref(''); const lastName = ref(''); const countryCode = ref('')
 const loading = ref(false); const saving = ref(false)
 const error = ref<string | null>(null)
 const fieldErrors = ref<Record<string, string>>({})
 const selectorOpen = ref(false)
 const router = useRouter(); const session = useSessionStore(); const toast = useToast()
 const fullName = computed(() => [data.value?.firstName, data.value?.lastName].filter(Boolean).join(' ') || 'Sin indicar')
 const countryName = computed(() => countryLabel(data.value?.countryCode))
 const selectedCountry = computed(() => countryLabel(countryCode.value))
 const roleLabel = computed(() => data.value?.roles.map(role => role === 'ADMINISTRATOR' ? 'Administrador de plataforma' : role).join(', ') || 'Sin indicar')
 async function load() {
  loading.value = true; error.value = null
  try {
   data.value = await profilesService.getMe()
   firstName.value = data.value.firstName ?? ''; lastName.value = data.value.lastName ?? ''; countryCode.value = data.value.countryCode ?? ''
  } catch (cause) { error.value = toApiError(cause).detail }
  finally { loading.value = false }
 }
 async function save() {
  if (saving.value || loading.value || !data.value) return
  fieldErrors.value = {}; error.value = null
  if (!countryCode.value) { fieldErrors.value = { countryCode: 'Selecciona un país.' }; return }
  saving.value = true
  try {
   const updated = await profilesService.replaceMe({ firstName: firstName.value || null, lastName: lastName.value || null, countryCode: countryCode.value })
   data.value = updated
   await session.load(true)
   toast.show('Perfil actualizado', 'success', 'Tus datos se guardaron.')
   await router.push({ name: 'profile' })
  } catch (cause) {
   const problem = toApiError(cause)
   fieldErrors.value = problem.fieldErrors ?? {}
   error.value = Object.keys(fieldErrors.value).length ? 'No se guardaron cambios. Corrige los datos para continuar.' : problem.detail
  } finally { saving.value = false }
 }
 function selectCountry(code: string) { countryCode.value = code; selectorOpen.value = false }
 return { data, firstName, lastName, countryCode, loading, saving, error, fieldErrors, fullName, countryName, selectedCountry, roleLabel, selectorOpen, load, save, selectCountry }
}
