import type { ApplicationResource } from '../types/Application'

export function applicationStatus(app: ApplicationResource): { label: string; tone: 'success' | 'danger' | 'neutral' } {
  if (!app.lastCheck) return { label: 'Sin comprobar', tone: 'neutral' }
  if (app.status === 'DISABLED') return { label: 'Deshabilitada', tone: 'neutral' }
  if (!app.verified && app.lastCheck.status === 'SATISFACTORY') return { label: 'Sin comprobar', tone: 'neutral' }
  if (!app.verified) return { label: 'Con falla', tone: 'danger' }
  return { label: 'Conectada', tone: 'success' }
}
export function lastCheckText(app: ApplicationResource, full = false, checked = false): string {
  if (!app.lastCheck) return 'Aún sin comprobar'
  const date = new Date(app.lastCheck.checkedAt)
  const parts = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(date)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(value => value.type === type)?.value ?? ''
  const day = `${part('day').padStart(2, '0')}/${part('month').padStart(2, '0')}${full ? '/' + part('year') : ''}`
  const time = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date)
  if (checked) return `${day} a las ${time}`
  return `${day} ${time} · ${app.lastCheck.status === 'SATISFACTORY' ? 'correcta' : 'con falla'}`
}
