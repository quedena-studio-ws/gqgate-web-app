import { ref, toValue, type MaybeRefOrGetter } from 'vue'
import { toApiError, type ApiError } from '@/shared/http/httpClient'
import { applicationsService } from '../services/applicationsService'
import type { ApplicationResource, UpdateApplicationResource } from '../types/Application'

function milliseconds(duration: string) {
  const match = /^PT(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?$/.exec(duration)
  return match ? String((Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0)) * 1000) : ''
}
export function useApplicationForm(applicationId?: MaybeRefOrGetter<string | undefined>) {
  const data = ref<ApplicationResource | null>(null)
  const loading = ref(false)
  const error = ref<ApiError | null>(null)
  const fieldErrors = ref<Record<string, string>>({})
  const emptyForm = () => ({ code: '', name: '', baseUrl: '', connectorType: 'STANDARD' as const, credential: '', readTimeout: '', writeTimeout: '' })
  const form = ref(emptyForm())
  let generation = 0
  async function load() {
    const current = ++generation
    const id = toValue(applicationId)
    data.value = null
    form.value = emptyForm()
    error.value = null
    fieldErrors.value = {}
    loading.value = !!id
    if (!id) return
    try {
      const app = await applicationsService.get(id)
      if (current !== generation) return
      data.value = app
      form.value = { code: app.code, name: app.name, baseUrl: app.baseUrl, connectorType: app.connectorType, credential: '', readTimeout: milliseconds(app.readTimeout), writeTimeout: milliseconds(app.writeTimeout) }
    } catch (cause) { if (current === generation) error.value = toApiError(cause) }
    finally { if (current === generation) loading.value = false }
  }
  function validate() {
    const fields: Record<string, string> = {}
    const value = form.value
    const id = toValue(applicationId)
    if (!id && (!value.code.trim() || value.code.length > 80)) fields.code = 'Escribe un código de hasta 80 caracteres.'
    if (!value.name.trim() || value.name.length > 150) fields.name = 'Escribe un nombre de hasta 150 caracteres.'
    try {
      const url = new URL(value.baseUrl)
      if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password || url.search || url.hash) throw new Error('Invalid URL')
    } catch { fields.baseUrl = 'Escribe una dirección válida con http:// o https://.' }
    if (!id && !value.credential.trim()) fields.credential = 'Falta la credencial. Pégala para registrar la aplicación.'
    for (const key of ['readTimeout', 'writeTimeout'] as const) {
      if (value[key] !== '' && (!Number.isSafeInteger(Number(value[key])) || Number(value[key]) < 1)) fields[key] = 'Usa un número entero de milisegundos mayor que cero.'
    }
    fieldErrors.value = fields
    return Object.keys(fields).length === 0
  }
  async function save(): Promise<ApplicationResource | null> {
    if (loading.value) return null
    error.value = null
    if (!validate()) {
      error.value = { status: 400, title: 'Validación', detail: 'Corrige los campos marcados.' }
      return null
    }
    const id = toValue(applicationId)
    const current = generation
    if (id && !data.value) return null
    loading.value = true
    const value = form.value
    const payload: UpdateApplicationResource = {
      name: value.name, baseUrl: value.baseUrl, connectorType: value.connectorType,
      ...(value.readTimeout !== '' ? { readTimeout: `PT${Number(value.readTimeout) / 1000}S` } : {}),
      ...(value.writeTimeout !== '' ? { writeTimeout: `PT${Number(value.writeTimeout) / 1000}S` } : {}),
    }
    try {
      const saved = id
        ? await applicationsService.update(id, payload)
        : await applicationsService.register({ ...payload, code: value.code, credential: value.credential })
      if (current !== generation) return null
      data.value = saved
      form.value.credential = ''
      return saved
    } catch (cause) {
      if (current !== generation) return null
      error.value = toApiError(cause)
      fieldErrors.value = { ...error.value.fieldErrors }
      if (!id && error.value.status === 409) fieldErrors.value.code = 'Ya existe una aplicación con este código. Elige otro.'
      return null
    } finally { if (current === generation) loading.value = false }
  }
  return { data, loading, error, fieldErrors, form, load, save }
}
