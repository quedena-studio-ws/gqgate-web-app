import { inject, readonly, ref, type App, type InjectionKey } from 'vue'
export type ToastTone = 'success' | 'info' | 'warning' | 'danger'
export interface Toast { id: number; message: string; tone: ToastTone; description?: string }
export function createToastService() {
 const toasts = ref<Toast[]>([])
 const timers = new Map<number, ReturnType<typeof setTimeout>>()
 let sequence = 0
 function dismiss(id: number) {
  clearTimeout(timers.get(id))
  timers.delete(id)
  toasts.value = toasts.value.filter(toast => toast.id !== id)
 }
 function show(message: string, tone: ToastTone = 'success', description?: string) {
  const id = ++sequence
  toasts.value.push({id, message, tone, description})
  timers.set(id, setTimeout(() => dismiss(id), 3000))
  return id
 }
 return { toasts: readonly(toasts), show, dismiss }
}
type ToastService = ReturnType<typeof createToastService>
const toastKey: InjectionKey<ToastService> = Symbol('toast')
export function createToastPlugin() {
 const service = createToastService()
 return { install(app: App) { app.provide(toastKey, service) } }
}
export function useToast(): ToastService {
 const service = inject(toastKey)
 if (!service) throw new Error('Install createToastPlugin() before using useToast()')
 return service
}
