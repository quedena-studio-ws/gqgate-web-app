import { afterEach, expect, it, vi } from 'vitest'
import { useAuditDateRange } from './useAuditDateRange'
afterEach(() => vi.useRealTimers())
it('applies inclusive UTC boundaries for a custom range and rejects reversed ranges without navigation', () => {
  const apply = vi.fn()
  const vm = useAuditDateRange(apply)
  vm.select('custom')
  expect(vm.custom.value).toBe(true)
  vm.from.value = '2026-10-31'
  vm.to.value = '2026-10-01'
  expect(vm.submit()).toBe(false)
  expect(vm.error.value).toBe('La fecha final debe ser igual o posterior a la inicial.')
  expect(apply).not.toHaveBeenCalled()
  vm.to.value = '2026-10-31'
  expect(vm.submit()).toBe(true)
  expect(apply).toHaveBeenCalledWith('2026-10-31T00:00:00.000Z', '2026-10-31T23:59:59.999Z')
  expect(vm.custom.value).toBe(false)
})
it('preserves the last-seven-days preset including the current UTC day', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-02T12:00:00Z'))
  const apply = vi.fn()
  const vm = useAuditDateRange(apply)
  vm.select('week')
  expect(apply).toHaveBeenCalledWith('2026-11-26T00:00:00.000Z', '2026-12-02T23:59:59.999Z')
})
