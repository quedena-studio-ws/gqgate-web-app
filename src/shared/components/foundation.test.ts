import { afterEach, expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/vue'
import GButton from './GButton.vue'
import GModal from './GModal.vue'
import GPagination from './GPagination.vue'
import { nextTick } from 'vue'
import { createToastService, createToastPlugin } from '../composables/useToast'
import ToastHarness from '@/test/ToastHarness.vue'

afterEach(()=>vi.useRealTimers())
it('renders button content and emits native click',async()=>{
 const clicked=vi.fn()
 render(GButton,{props:{onClick:clicked,icon:'add'},slots:{default:'Registrar aplicación'}})
 await fireEvent.click(screen.getByRole('button',{name:'Registrar aplicación'}))
 expect(clicked).toHaveBeenCalledTimes(1)
 expect(screen.getByText('add')).toHaveAttribute('aria-hidden','true')
})
it('disables a loading button and exposes busy state',()=>{
 render(GButton,{props:{loading:true},slots:{default:'Guardar'}})
 expect(screen.getByRole('button')).toBeDisabled()
 expect(screen.getByRole('button')).toHaveAttribute('aria-busy','true')
})
it('closes modal on Escape and scrim but not body click',async()=>{
 const {emitted}=render(GModal,{props:{open:true,title:'Confirmar',primaryLabel:'Aceptar'},slots:{default:'Contenido'}})
 await fireEvent.click(screen.getByText('Contenido'))
 expect(emitted().close).toBeUndefined()
 await fireEvent.keyDown(document,{key:'Escape'})
 expect(emitted().close).toHaveLength(1)
 await fireEvent.click(screen.getByTestId('modal-scrim'))
 expect(emitted().close).toHaveLength(2)
 await fireEvent.click(screen.getByRole('button',{name:'Aceptar'}))
 expect(emitted().primary).toHaveLength(1)
})
it('does not render or close a hidden modal',async()=>{
 const {emitted}=render(GModal,{props:{open:false,title:'Hidden'}})
 expect(screen.queryByRole('dialog')).toBeNull()
 await fireEvent.keyDown(document,{key:'Escape'})
 expect(emitted().close).toBeUndefined()
})
it('auto-dismisses toast at 3000ms; manual dismiss is idempotent',()=>{
 vi.useFakeTimers()
 const toast=createToastService()
 const one=toast.show('Guardado','success')
 const two=toast.show('Error','danger')
 expect(one).not.toBe(two)
 expect(toast.toasts.value).toHaveLength(2)
 toast.dismiss(two)
 toast.dismiss(two)
 vi.advanceTimersByTime(2999)
 expect(toast.toasts.value.map(t=>t.message)).toEqual(['Guardado'])
 vi.advanceTimersByTime(1)
 expect(toast.toasts.value).toEqual([])
})
it('shares plugin toasts through useToast and removes the rendered notice at 3000ms', async () => {
 vi.useFakeTimers()
 render(ToastHarness, { global: { plugins: [createToastPlugin()] } })
 await fireEvent.click(screen.getByRole('button', { name: 'Notify' }))
 expect(screen.getByText('Perfil actualizado')).toBeInTheDocument()
 vi.advanceTimersByTime(3000)
 await nextTick()
 expect(screen.queryByText('Perfil actualizado')).toBeNull()
})
it('shows one-based pagination, disables boundaries and emits zero-based page',async()=>{
 const {emitted,rerender}=render(GPagination,{props:{page:0,totalPages:3}})
 expect(screen.getByText('Página 1 de 3')).toBeInTheDocument()
 expect(screen.getByRole('button',{name:'Página anterior'})).toBeDisabled()
 await fireEvent.click(screen.getByRole('button',{name:'Página siguiente'}))
 expect(emitted()['update:page']).toEqual([[1]])
 await rerender({page:2,totalPages:3})
 expect(screen.getByRole('button',{name:'Página siguiente'})).toBeDisabled()
 await fireEvent.click(screen.getByRole('button',{name:'Página anterior'}))
 expect(emitted()['update:page']).toEqual([[1],[1]])
})
it('handles an empty page without offering invalid navigation',()=>{
 render(GPagination,{props:{page:0,totalPages:0}})
 expect(screen.getByText('Página 0 de 0')).toBeInTheDocument()
 expect(screen.getByRole('button',{name:'Página anterior'})).toBeDisabled()
 expect(screen.getByRole('button',{name:'Página siguiente'})).toBeDisabled()
})
