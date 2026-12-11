import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { ProfileResource } from '@/modules/profiles/types/Profile'
import { profilesService } from '@/modules/profiles/services/profilesService'
import { iamService } from '@/modules/iam/services/iamService'
import { resetCsrf, toApiError } from '@/shared/http/httpClient'

export const useSessionStore = defineStore('session', () => {
  const profile = ref<ProfileResource | null>(null)
  const roles = computed(() => profile.value?.roles ?? [])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const loaded = ref(false)
  let pending: Promise<void> | undefined
  let generation = 0
  function load(force = false): Promise<void> {
    if (pending) return pending
    if (loaded.value && !force) return Promise.resolve()
    loading.value = true
    error.value = null
    const currentGeneration = generation
    const request = (async () => {
      try {
        const result = await profilesService.getMe()
        if (generation !== currentGeneration) return
        profile.value = result
        loaded.value = true
      } catch (cause) {
        if (generation !== currentGeneration) return
        profile.value = null
        const unauthorized = toApiError(cause).status === 401
        loaded.value = unauthorized
        error.value = unauthorized ? null : 'Could not load session'
      } finally {
        if (generation === currentGeneration) {
          loading.value = false
          pending = undefined
        }
      }
    })()
    pending = request
    return request
  }
  function clear() {
    generation++
    profile.value = null
    loaded.value = false
    error.value = null
    loading.value = false
    pending = undefined
    resetCsrf()
  }
  async function signOut(): Promise<boolean> {
    try {
      await iamService.signOut()
      clear()
      return true
    } catch {
      error.value = 'Could not sign out'
      return false
    }
  }
  return { profile, roles, loading, error, loaded, load, clear, signOut }
})
