import { computed, onScopeDispose, ref, watch } from 'vue'
import { toApiError, type ApiError } from '@/shared/http/httpClient'
import { consoleService as service } from '../services/consoleService'
import type { ActionOutcome, ConsoleAction, ConsoleResource, FieldValue, ResourcePage, ResourceRow } from '../types/Console'
import { isActionAvailable } from './consoleFormat'
const PAGE_SIZE = 10
export interface ActionRequest { action: ConsoleAction; row: ResourceRow | null; key: string }
function newKey(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
}
export function useResource(applicationId: () => string, resource: () => ConsoleResource) {
  const data = ref<ResourcePage | null>(null)
  const loading = ref(false)
  const error = ref<ApiError | null>(null)
  const query = ref('')
  const page = ref(0)
  const request = ref<ActionRequest | null>(null)
  const sending = ref(false)
  const outcome = ref<ActionOutcome | null>(null)
  const requestError = ref<ApiError | null>(null)
  let generation = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const collectionActions = computed(() => resource().actions.filter(action => action.scope === 'COLLECTION'))
  const itemActions = computed(() => resource().actions.filter(action => action.scope === 'ITEM'))
  function actionsFor(row: ResourceRow): ConsoleAction[] {
    return itemActions.value.filter(action => isActionAvailable(action, row))
  }
  const range = computed(() => data.value && data.value.totalElements ? `Mostrando ${data.value.page * data.value.size + 1}–${data.value.page * data.value.size + data.value.content.length} de ${data.value.totalElements}` : '')
  async function load() {
    const current = ++generation
    loading.value = true; error.value = null
    try {
      const result = await service.listResource(applicationId(), resource().id, query.value, page.value, PAGE_SIZE)
      if (current === generation) data.value = result
    } catch (cause) { if (current === generation) { data.value = null; error.value = toApiError(cause) } }
    finally { if (current === generation) loading.value = false }
  }
  function setPage(value: number) { page.value = value; void load() }
  function open(action: ConsoleAction, row: ResourceRow | null = null) {
    request.value = { action, row, key: newKey() }
    outcome.value = null; requestError.value = null
  }
  function close() { request.value = null; outcome.value = null; requestError.value = null }
  /** Sends once with the dialog's idempotency key; a repeated click reuses the same key. */
  async function submit(fields: Record<string, FieldValue>): Promise<ActionOutcome | null> {
    const current = request.value
    if (!current || sending.value) return null
    sending.value = true; requestError.value = null; outcome.value = null
    try {
      const result = await service.execute(applicationId(), resource().id, current.action.id, current.row?.id ?? null, fields, current.key)
      outcome.value = result
      if (result.status !== 'REJECTED') void load()
      return result
    } catch (cause) {
      requestError.value = toApiError(cause)
      return null
    } finally { sending.value = false }
  }
  watch(query, () => {
    clearTimeout(timer)
    timer = setTimeout(() => { page.value = 0; void load() }, 300)
  })
  onScopeDispose(() => { generation++; clearTimeout(timer) })
  return { data, loading, error, query, page, range, request, sending, outcome, requestError, collectionActions, itemActions, actionsFor, load, setPage, open, close, submit }
}
