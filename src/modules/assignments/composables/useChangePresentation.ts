import { computed } from 'vue'
import type { AccessChangeResource } from '../types/Assignment'
export function formatDate(value?: string | null) {
  if (!value) return undefined
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  const parts = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(date)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value ?? ''
  return `${part('day').padStart(2, '0')}/${part('month').padStart(2, '0')} ${part('hour')}:${part('minute')}`
}
export function useChangePresentation(change: () => AccessChangeResource | null, appName: () => string) {
  const actionLabel = computed(() => change()?.action === 'REMOVE' ? 'Retirar rol' : 'Asignar rol')
  const finalLabel = computed(() => change()?.status === 'CONFIRMED' ? 'Confirmada' : change()?.status === 'REJECTED' ? 'Rechazada' : change()?.status === 'PREPARED' ? 'Preparada' : 'Por confirmar')
  const steps = computed(() => change()?.status === 'PREPARED' ? [
    { label: 'Preparada', date: formatDate(change()?.createdAt), color: 'bg-text-primary' },
  ] : [
    { label: 'Preparada', date: formatDate(change()?.createdAt), color: 'bg-text-primary' },
    { label: 'Enviada', date: undefined, color: change()?.status === 'PREPARED' ? 'bg-border-subtle' : 'bg-text-primary' },
    { label: finalLabel.value, date: change()?.status === 'UNCERTAIN' ? 'Esperando respuesta' : formatDate(change()?.updatedAt), color: change()?.status === 'CONFIRMED' ? 'bg-secondary-base' : change()?.status === 'REJECTED' ? 'bg-danger-base' : 'bg-tertiary-base' },
  ])
  const message = computed(() => {
    const operation = change()
    if (!operation) return ''
    if (operation.status === 'REJECTED') return `${appName()} rechazó la solicitud. Motivo informado: ${operation.reason ?? 'No se informó un motivo.'} No cambió ninguna asignación.`
    if (operation.status === 'CONFIRMED') return operation.action === 'ASSIGN'
      ? `${appName()} confirmó la asignación. La lista de roles se actualizó consultando a la aplicación.`
      : `${appName()} confirmó la retirada. Si el usuario tiene sesiones abiertas, el efecto depende de la política de la aplicación; no se promete una revocación inmediata.`
    return `No recibimos una respuesta clara de ${appName()}. No sabemos si el cambio se aplicó, así que no lo damos por exitoso, fallido ni revertido.`
  })
  return { actionLabel, finalLabel, steps, message }
}
