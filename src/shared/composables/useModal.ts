import { nextTick, onBeforeUnmount, ref, watch, type Ref } from 'vue'
export function useModal(open: () => boolean, close: () => void) {
 const panel = ref<HTMLElement | null>(null)
 let previous: HTMLElement | null = null
 function keydown(event: KeyboardEvent) {
  if (!open()) return
  if (event.key === 'Escape') { event.preventDefault(); close() }
  if (event.key !== 'Tab') return
  const controls = panel.value?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]')
  const first = controls?.[0]
  const last = controls?.[controls.length - 1]
  if (!first || !last) { event.preventDefault(); panel.value?.focus(); return }
  if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.value)) { event.preventDefault(); last.focus() }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
 }
 watch(open, async value => {
  if (value) {
   previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
   document.addEventListener('keydown', keydown)
   await nextTick()
   if (open()) panel.value?.focus()
  } else {
   document.removeEventListener('keydown', keydown)
   previous?.focus()
  }
 }, { immediate: true, flush: 'post' })
 onBeforeUnmount(() => { document.removeEventListener('keydown', keydown); if (open()) previous?.focus() })
 return { panel } satisfies { panel: Ref<HTMLElement | null> }
}
