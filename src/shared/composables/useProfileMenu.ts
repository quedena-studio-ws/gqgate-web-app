import { onBeforeUnmount, onMounted, ref } from 'vue'
export function useProfileMenu() {
 const open = ref(false)
 const root = ref<HTMLElement | null>(null)
 function close() { open.value = false }
 function outside(event: PointerEvent) {
  if (event.target instanceof Node && !root.value?.contains(event.target)) close()
 }
 function keydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) {
   close()
   root.value?.querySelector<HTMLButtonElement>('button')?.focus()
  }
 }
 onMounted(() => { document.addEventListener('pointerdown', outside); document.addEventListener('keydown', keydown) })
 onBeforeUnmount(() => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', keydown) })
 return { open, root, close }
}
