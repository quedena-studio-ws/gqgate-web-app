import { computed, onScopeDispose, ref, watch } from 'vue'
import { toApiError, type ApiError } from '@/shared/http/httpClient'
import { consoleService as service } from '../services/consoleService'
import type { ConsoleApplication, ConsoleCatalog, ConsoleMetric, MetricData, Period } from '../types/Console'
import { defaultPeriod } from './consoleFormat'
export interface MetricState { metric: ConsoleMetric; loading: boolean; data: MetricData | null; error: ApiError | null }
export function useConsole(applicationId: () => string) {
  const application = ref<ConsoleApplication | null>(null)
  const disabled = computed(() => application.value?.status === 'DISABLED')
  const catalog = ref<ConsoleCatalog | null>(null)
  const loading = ref(false)
  const error = ref<ApiError | null>(null)
  const period = ref<Period>(defaultPeriod())
  const draft = ref<Period>({ ...period.value })
  const periodError = ref('')
  const metrics = ref<MetricState[]>([])
  let generation = 0
  const sections = computed(() => {
    const groups = new Map<string, MetricState[]>()
    for (const state of metrics.value) {
      const key = state.metric.section ?? 'Métricas'
      groups.set(key, [...(groups.get(key) ?? []), state])
    }
    return [...groups.entries()].map(([title, items]) => ({ title, items }))
  })
  const hasPeriodMetrics = computed(() => metrics.value.some(state => state.metric.period))
  async function loadMetric(state: MetricState, current: number) {
    state.loading = true; state.error = null; state.data = null
    try {
      const data = await service.getMetric(applicationId(), state.metric.id, state.metric.period ? period.value : undefined)
      if (current !== generation) return
      if (data.widget !== state.metric.widget) throw { status: 502, title: 'Incompatible', detail: 'La métrica no corresponde a su widget' }
      state.data = data
    } catch (cause) { if (current === generation) state.error = toApiError(cause) }
    finally { if (current === generation) state.loading = false }
  }
  function loadMetrics(onlyPeriod = false) {
    const current = generation
    for (const state of metrics.value) if (!onlyPeriod || state.metric.period) void loadMetric(state, current)
  }
  async function load() {
    const current = ++generation
    loading.value = true; error.value = null; catalog.value = null; metrics.value = []
    try {
      const result = await service.getCatalog(applicationId())
      if (current !== generation) return
      catalog.value = result
      metrics.value = result.metrics.map(metric => ({ metric, loading: true, data: null, error: null }))
      loadMetrics()
    } catch (cause) { if (current === generation) error.value = toApiError(cause) }
    finally { if (current === generation) loading.value = false }
  }
  function applyPeriod(): boolean {
    periodError.value = ''
    if (!draft.value.from || !draft.value.to) { periodError.value = 'Elige la fecha inicial y la final'; return false }
    if (draft.value.from > draft.value.to) { periodError.value = 'La fecha inicial debe ser anterior o igual a la final'; return false }
    period.value = { ...draft.value }
    generation++
    loadMetrics(true)
    return true
  }
  /** Loads the application header data, then the console unless administration is disabled. */
  async function initialize() {
    try { application.value = await service.getApplication(applicationId()) } catch { application.value = null }
    if (!disabled.value) await load()
  }
  function retry(state: MetricState) { void loadMetric(state, generation) }
  watch(applicationId, () => { void initialize() })
  onScopeDispose(() => { generation++ })
  return { application, disabled, initialize, catalog, loading, error, period, draft, periodError, metrics, sections, hasPeriodMetrics, load, applyPeriod, retry }
}
