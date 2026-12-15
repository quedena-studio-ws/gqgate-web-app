import type { CellValue, ColumnType, ConsoleAction, ResourceRow, Unit } from '../types/Console'
/** Catalog visibility uses raw values, never localized cell formatting. */
export function isActionAvailable(action: ConsoleAction, row: ResourceRow): boolean {
  const rule = action.availableWhen
  return rule == null || rule.values.includes(String(row.values[rule.column] ?? ''))
}
const LIMA = 'America/Lima'
export function formatNumber(value: number | null | undefined, unit: Unit, currency: string | null): string {
  if (value === null || value === undefined) return 'Sin dato'
  if (unit === 'CURRENCY' && currency) return new Intl.NumberFormat('es-PE', { style: 'currency', currency }).format(value)
  if (unit === 'PERCENT') return `${new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 }).format(value)} %`
  if (unit === 'DECIMAL') return new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)
  return new Intl.NumberFormat('es-PE', { maximumFractionDigits: 0 }).format(value)
}
export function formatCell(value: CellValue, type: ColumnType): string {
  if (value === null || value === undefined || value === '') return '—'
  if (type === 'BOOLEAN') return value === true ? 'Sí' : 'No'
  if (type === 'NUMBER' && typeof value === 'number') return new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 }).format(value)
  if (type === 'DATE' && typeof value === 'string') return formatDay(value)
  if (type === 'DATETIME' && typeof value === 'string') {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('es-PE', { timeZone: LIMA, dateStyle: 'short', timeStyle: 'short' }).format(date)
  }
  return String(value)
}
export function formatDay(value: string): string {
  const [year, month, day] = value.split('-')
  return year && month && day ? `${day}/${month}/${year}` : value
}
/** Today in America/Lima as YYYY-MM-DD. */
export function limaToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: LIMA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
export function shiftDays(day: string, days: number): string {
  const date = new Date(`${day}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
/** Last 30 days including today, in America/Lima. */
export function defaultPeriod(now = new Date()) {
  const to = limaToday(now)
  return { from: shiftDays(to, -29), to }
}
/** datetime-local values are Lima wall time; Peru has no daylight saving time. */
export function limaDateTime(local: string): string {
  return local.length === 16 ? `${local}:00-05:00` : `${local}-05:00`
}
/** Day with its weekday, e.g. "sáb 06/12/2026"; dates are calendar days, so no time zone shift. */
export function formatDayLong(value: string): string {
  const date = new Date(`${value}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return value
  const weekday = new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', weekday: 'short' }).format(date).replace('.', '')
  return `${weekday} ${formatDay(value)}`
}
/** Smallest "nice" axis maximum (1, 2, 2.5 or 5 times a power of ten) at or above the value. */
export function niceMax(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1
  const power = 10 ** Math.floor(Math.log10(value))
  for (const step of [1, 2, 2.5, 5, 10]) if (step * power >= value) return step * power
  return 10 * power
}
