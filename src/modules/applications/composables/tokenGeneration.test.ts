import { beforeEach, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { render } from '@testing-library/vue'
import { applicationsService } from '../services/applicationsService'
import { useApplicationConnection } from './useApplicationConnection'
import { useApplicationForm } from './useApplicationForm'
import type { ApplicationResource, GeneratedToken } from '../types/Application'

vi.mock('../services/applicationsService', () => ({ applicationsService: { get: vi.fn(), register: vi.fn(), generateToken: vi.fn(), check: vi.fn(), setAdministration: vi.fn() } }))
const app: ApplicationResource = { id: 'app', code: 'payroll', name: 'Payroll', baseUrl: 'https://example.com', connectorType: 'STANDARD', readTimeout: 'PT3S', writeTimeout: 'PT5S', status: 'ENABLED', verified: false, lastCheck: null, tokenConfigured: false, tokenGeneratedAt: null }
const generated: GeneratedToken = { tokenSha256: 'a'.repeat(64), environmentVariable: 'GQGATE_TOKEN_SHA256', generatedAt: '2026-12-01T17:42:00Z', application: { ...app, tokenConfigured: true, tokenGeneratedAt: '2026-12-01T17:42:00Z' } }
beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(applicationsService.get).mockResolvedValue(app)
})
it('registers without a credential or validation requirement', async () => {
  vi.mocked(applicationsService.register).mockResolvedValue(app)
  const vm = useApplicationForm()
  Object.assign(vm.form.value, { code: app.code, name: app.name, baseUrl: app.baseUrl })
  expect(await vm.save()).toEqual(app)
  expect(applicationsService.register).toHaveBeenCalledExactlyOnceWith({ code: app.code, name: app.name, baseUrl: app.baseUrl, connectorType: 'STANDARD' })
  expect(vm.form.value).not.toHaveProperty('credential')
})
it('generates once while pending and auto-opens only the new response hash', async () => {
  let finish!: (value: GeneratedToken) => void
  vi.mocked(applicationsService.generateToken).mockReturnValue(new Promise(resolve => { finish = resolve }))
  const vm = useApplicationConnection()
  await vm.load('app')
  expect(vm.hashOpen.value).toBe(false)
  expect(vm.generatedToken.value).toBeNull()
  const pending = vm.generateToken()
  expect(vm.generating.value).toBe(true)
  expect(await vm.generateToken()).toBe(false)
  expect(applicationsService.generateToken).toHaveBeenCalledExactlyOnceWith('app')
  finish(generated)
  expect(await pending).toBe(true)
  expect(vm.generating.value).toBe(false)
  expect(vm.generatedToken.value).toEqual(generated)
  expect(vm.hashOpen.value).toBe(true)
  expect(vm.data.value).toEqual(generated.application)
  await vm.load('app')
  expect(vm.generatedToken.value).toBeNull()
  expect(vm.hashOpen.value).toBe(false)
})
it('blocks checks and enabling before token generation', async () => {
  const vm = useApplicationConnection()
  await vm.load('app')
  expect(vm.status.value).toEqual({ label: 'Token pendiente', tone: 'warning' })
  expect(await vm.check()).toBe(false)
  expect(await vm.enable()).toBe(false)
  expect(applicationsService.check).not.toHaveBeenCalled()
  expect(applicationsService.setAdministration).not.toHaveBeenCalled()
  expect(vm.data.value).toEqual(app)
})
it('requires the exact code for connected regeneration, and preserves state on rejection', async () => {
  const connected = { ...generated.application, verified: true, lastCheck: { status: 'SATISFACTORY' as const, checkedAt: generated.generatedAt, reason: null, roleCardinality: null } }
  vi.mocked(applicationsService.get).mockResolvedValue(connected)
  vi.mocked(applicationsService.generateToken).mockRejectedValue({ status: 500, detail: 'Unavailable' })
  const vm = useApplicationConnection()
  await vm.load('app')
  expect(await vm.generateToken()).toBe(false)
  vm.openRegenerate()
  expect(vm.canRegenerate.value).toBe(false)
  vm.confirmationCode.value = 'Payroll'
  expect(await vm.generateToken()).toBe(false)
  expect(applicationsService.generateToken).not.toHaveBeenCalled()
  vm.confirmationCode.value = app.code
  expect(vm.canRegenerate.value).toBe(true)
  expect(await vm.generateToken()).toBe(false)
  expect(applicationsService.generateToken).toHaveBeenCalledTimes(1)
  expect(vm.data.value).toEqual(connected)
  expect(vm.generatedToken.value).toBeNull()
  expect(vm.regenerateOpen.value).toBe(true)
  expect(vm.error.value?.detail).toBe('Unavailable')
})
it('regenerates unverified tokens after confirmation without requiring a code', async () => {
  vi.mocked(applicationsService.get).mockResolvedValue(generated.application)
  vi.mocked(applicationsService.generateToken).mockResolvedValue(generated)
  const vm = useApplicationConnection()
  await vm.load('app')
  expect(vm.generatedToken.value).toBeNull()
  expect(vm.hashOpen.value).toBe(false)
  vm.openRegenerate()
  expect(vm.canRegenerate.value).toBe(true)
  expect(await vm.generateToken()).toBe(true)
  expect(vm.regenerateOpen.value).toBe(false)
  expect(vm.hashOpen.value).toBe(true)
})
it.each(['success', 'unavailable', 'rejected'])('copies only the hash or offers selectable manual copy: %s', async outcome => {
  const writeText = vi.fn().mockImplementation(() => outcome === 'rejected' ? Promise.reject(new Error('Denied')) : Promise.resolve())
  vi.stubGlobal('navigator', { clipboard: outcome === 'unavailable' ? undefined : { writeText } })
  try {
    vi.mocked(applicationsService.generateToken).mockResolvedValue(generated)
    const vm = useApplicationConnection()
    await vm.load('app')
    await vm.generateToken()
    expect(await vm.copyHash()).toBe(outcome === 'success')
    expect(vm.copied.value).toBe(outcome === 'success')
    expect(vm.copyFallback.value).toBe(outcome !== 'success')
    expect(vm.generatedToken.value?.tokenSha256).toBe(generated.tokenSha256)
    if (outcome !== 'unavailable') expect(writeText).toHaveBeenCalledExactlyOnceWith(generated.tokenSha256)
    else expect(writeText).not.toHaveBeenCalled()
  } finally { vi.unstubAllGlobals() }
})
it('clears the hash on unmount and ignores a late generation response', async () => {
  vi.mocked(applicationsService.generateToken).mockResolvedValue(generated)
  let vm!: ReturnType<typeof useApplicationConnection>
  const Harness = defineComponent({ setup() { vm = useApplicationConnection(); return () => null } })
  const mounted = render(Harness)
  await vm.load('app')
  await vm.generateToken()
  expect(vm.generatedToken.value?.tokenSha256).toBe(generated.tokenSha256)
  mounted.unmount()
  expect(vm.generatedToken.value).toBeNull()
  expect(vm.hashOpen.value).toBe(false)

  let finish!: (value: GeneratedToken) => void
  vi.mocked(applicationsService.generateToken).mockReturnValue(new Promise(resolve => { finish = resolve }))
  const late = render(Harness)
  await vm.load('app')
  const pending = vm.generateToken()
  late.unmount()
  finish(generated)
  expect(await pending).toBe(false)
  expect(vm.generatedToken.value).toBeNull()
})
it('clears the hash when the route identity changes and ignores late clipboard results', async () => {
  let finish!: () => void
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn(() => new Promise<void>(resolve => { finish = resolve })) } })
  try {
    vi.mocked(applicationsService.generateToken).mockResolvedValue(generated)
    const vm = useApplicationConnection()
    await vm.load('app')
    await vm.generateToken()
    const copy = vm.copyHash()
    await vm.load('other')
    finish()
    expect(await copy).toBe(false)
    expect(vm.generatedToken.value).toBeNull()
    expect(vm.copied.value).toBe(false)
  } finally { vi.unstubAllGlobals() }
})
