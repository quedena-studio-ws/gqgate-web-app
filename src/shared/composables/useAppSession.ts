import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '@/stores/session'
import { useToast } from './useToast'
export function useAppSession() {
 const session = useSessionStore()
 const router = useRouter()
 const toast = useToast()
 const name = computed(() => [session.profile?.firstName, session.profile?.lastName].filter(Boolean).join(' ') || 'Mi perfil')
 const initials = computed(() => [session.profile?.firstName?.[0], session.profile?.lastName?.[0]].filter(Boolean).join('') || '—')
 const roleLabel = computed(() => session.roles.includes('ADMINISTRATOR') ? 'Admin. de plataforma' : undefined)
 function profile() { void router.push('/profile') }
 async function signOut() {
  const success = await session.signOut()
  if (success) {
   toast.show('Sesión cerrada', 'info', 'Tu sesión terminó. Vuelve a ingresar cuando quieras.')
   await router.push({ name: 'login' })
  } else toast.show('No se pudo cerrar la sesión', 'danger')
 }
 return { name, initials, roleLabel, profile, signOut }
}
