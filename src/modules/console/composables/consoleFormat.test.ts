import { expect, it } from 'vitest'
import { defaultPeriod, formatCell, formatNumber, isActionAvailable, limaDateTime, limaToday } from './consoleFormat'
import type { CellValue, ConsoleAction } from '../types/Console'

const action: ConsoleAction = { id: 'enable', title: 'Activar', scope: 'ITEM', danger: false, confirmation: null, fields: [] }
it.each<[CellValue, string]>([[true, 'true'], [false, 'false'], [12.5, '12.5'], [0, '0'], [null, ''], ['Activo', 'Activo']])('matches the raw text form of %s against %s', (value, text) => {
  expect(isActionAvailable({ ...action, availableWhen: { column: 'status', values: [text] } }, { id: 'row', values: { status: value } })).toBe(true)
})
it.each([undefined, null])('offers an action with rule %s on every row', availableWhen => {
  expect(isActionAvailable({ ...action, availableWhen }, { id: 'row', values: { status: 'Activo' } })).toBe(true)
})
it('hides actions when the value is not in the list, without changing the row or action', () => {
  const restricted = { ...action, availableWhen: { column: 'status', values: ['Inactivo', 'Pendiente'] } }
  const row = { id: 'row', values: { status: 'Activo' } }
  expect(isActionAvailable(restricted, row)).toBe(false)
  expect(row).toEqual({ id: 'row', values: { status: 'Activo' } })
  expect(restricted.availableWhen.values).toEqual(['Inactivo', 'Pendiente'])
})
it('matches any listed value and hides an action with an empty list', () => {
  const row = { id: 'row', values: { status: 'Pendiente' } }
  expect(isActionAvailable({ ...action, availableWhen: { column: 'status', values: ['Inactivo', 'Pendiente'] } }, row)).toBe(true)
  expect(isActionAvailable({ ...action, availableWhen: { column: 'status', values: [] } }, row)).toBe(false)
})
it('uses the Lima calendar day for the default 30-day period', () => {
  const lateNightUtc = new Date('2026-12-16T03:00:00Z') // 22:00 of Dec 15 in Lima
  expect(limaToday(lateNightUtc)).toBe('2026-12-15')
  expect(defaultPeriod(lateNightUtc)).toEqual({ from: '2026-11-16', to: '2026-12-15' })
})
it('formats values by unit and column type', () => {
  expect(formatNumber(1234, 'COUNT', null)).toMatch(/1.?234/)
  expect(formatNumber(10.5, 'CURRENCY', 'PEN')).toContain('10.50')
  expect(formatNumber(12.5, 'PERCENT', null)).toBe('12.5 %')
  expect(formatNumber(null, 'COUNT', null)).toBe('Sin dato')
  expect(formatCell(true, 'BOOLEAN')).toBe('Sí')
  expect(formatCell('2026-12-01', 'DATE')).toBe('01/12/2026')
  expect(formatCell(null, 'TEXT')).toBe('—')
})
it('sends datetime fields with the Lima offset', () => {
  expect(limaDateTime('2026-12-15T10:30')).toBe('2026-12-15T10:30:00-05:00')
})
it('rounds the axis maximum up to 1, 2, 2.5 or 5 times a power of ten', async () => {
  const { niceMax, formatDayLong } = await import('./consoleFormat')
  expect([0, 1, 3, 7, 11, 23, 240].map(niceMax)).toEqual([1, 1, 5, 10, 20, 25, 250])
  expect(formatDayLong('2026-12-06')).toBe('dom 06/12/2026')
})
