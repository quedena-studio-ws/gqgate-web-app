import type { Pinia } from 'pinia'
import type { NavigationGuard } from 'vue-router'
import { useSessionStore } from '@/stores/session'
export function createAuthGuard(pinia: Pinia): NavigationGuard {
  return async to => {
    if (to.meta.public) return true
    const session = useSessionStore(pinia)
    await session.load()
    return session.profile ? true : { name: 'login', query: { redirect: to.fullPath } }
  }
}
