import { expect, it } from 'vitest'
import { defaultPeriod, formatCell, formatNumber, limaDateTime, limaToday } from './consoleFormat'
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
