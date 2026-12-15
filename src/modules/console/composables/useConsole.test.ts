import { beforeEach, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { effectScope } from 'vue'
import { consoleService } from '../services/consoleService'
import { useConsole } from './useConsole'
vi.mock('../services/consoleService', () => ({ consoleService: { getCatalog: vi.fn(), getMetric: vi.fn() } }))
const kpi = { id: 'users.registered', title: 'Usuarios', subtitle: null, section: 'Uso', widget: 'KPI' as const, unit: 'COUNT' as const, currency: null, period: false }
const series = { ...kpi, id: 'movements.daily', title: 'Movimientos', section: null, widget: 'TIME_SERIES' as const, period: true }
beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(consoleService.getCatalog).mockResolvedValue({ available: true, metrics: [kpi, series], resources: [] })
})
function setup() {
  let vm!: ReturnType<typeof useConsole>
  effectScope().run(() => { vm = useConsole(() => 'app') })
  return vm
}
it('loads every metric, sends the period only to period metrics and groups by section', async () => {
  vi.mocked(consoleService.getMetric).mockImplementation(async (_app, id) => id === kpi.id ? { metricId: id, widget: 'KPI', unit: 'COUNT', currency: null, value: 4 } : { metricId: id, widget: 'TIME_SERIES', unit: 'COUNT', currency: null, points: [] })
  const vm = setup()
  await vm.load(); await flushPromises()
  expect(consoleService.getMetric).toHaveBeenCalledWith('app', 'users.registered', undefined)
  expect(consoleService.getMetric).toHaveBeenCalledWith('app', 'movements.daily', vm.period.value)
  expect(vm.sections.value.map(section => section.title)).toEqual(['Uso', 'Métricas'])
  expect(vm.metrics.value[0]!.data?.value).toBe(4)
})
it('rejects an inverted period without calling the application and keeps the current one', async () => {
  vi.mocked(consoleService.getMetric).mockResolvedValue({ metricId: 'x', widget: 'KPI', unit: 'COUNT', currency: null, value: 1 })
  const vm = setup()
  await vm.load(); await flushPromises()
  const before = { ...vm.period.value }
  vi.mocked(consoleService.getMetric).mockClear()
  vm.draft.value = { from: '2026-12-10', to: '2026-12-01' }
  expect(vm.applyPeriod()).toBe(false)
  expect(vm.periodError.value).toContain('anterior o igual')
  expect(vm.period.value).toEqual(before)
  expect(consoleService.getMetric).not.toHaveBeenCalled()
  vm.draft.value = { from: '2026-12-01', to: '2026-12-10' }
  expect(vm.applyPeriod()).toBe(true); await flushPromises()
  expect(consoleService.getMetric).toHaveBeenCalledTimes(1)
  expect(consoleService.getMetric).toHaveBeenCalledWith('app', 'movements.daily', { from: '2026-12-01', to: '2026-12-10' })
})
it('marks only the failing metric as unavailable, including data for another widget', async () => {
  vi.mocked(consoleService.getMetric).mockImplementation(async (_app, id) => id === kpi.id ? { metricId: id, widget: 'KPI', unit: 'COUNT', currency: null, value: 4 } : { metricId: id, widget: 'KPI', unit: 'COUNT', currency: null, value: 9 })
  const vm = setup()
  await vm.load(); await flushPromises()
  expect(vm.metrics.value[0]!.error).toBeNull()
  expect(vm.metrics.value[1]!.error?.status).toBe(502)
  expect(vm.metrics.value[1]!.data).toBeNull()
})
