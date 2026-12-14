/// <reference types="node" />
// @vitest-environment node
import { EventEmitter } from 'node:events'
import { readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('node:fs/promises', () => ({ mkdir: vi.fn(), writeFile: vi.fn() }))
vi.mock('node:child_process', () => ({ spawn: vi.fn() }))
vi.mock('@playwright/test', () => ({ chromium: {}, expect: vi.fn() }))
const scriptPath = '../../scripts/e2e-live.mjs'
type SessionContext = { request: { get: (url: string) => Promise<{ ok: () => boolean; status: () => number; json: () => Promise<{ id: string }[]> }> } }
const script = await import(scriptPath) as {
  configureWallet: (hash: string) => Promise<void>
  runLiveE2e: () => Promise<void>
  gateUserRoleIds: (context: SessionContext, base: string, appId: string, userId: string) => Promise<string[]>
}
const hash = 'a'.repeat(64)
beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers()
  vi.stubEnv('WALLET_RECONFIGURE_CMD', 'restart-wallet')
  vi.stubEnv('WALLET_HASH_FILE', undefined)
  vi.stubEnv('WALLET_HEALTH_URL', undefined)
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200 }))
  vi.mocked(spawn).mockImplementation(() => {
    const child = new EventEmitter()
    queueMicrotask(() => child.emit('exit', 0))
    return child as ReturnType<typeof spawn>
  })
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs() })
it('fails before any live side effect when the wallet restart command is missing', async () => {
  vi.stubEnv('WALLET_RECONFIGURE_CMD', undefined)
  const message = 'Set WALLET_RECONFIGURE_CMD to a shell command that restarts the wallet using GQGATE_TOKEN_SHA256 before running e2e:live.'
  await expect(script.runLiveE2e()).rejects.toThrow(message)
  await expect(script.configureWallet(hash)).rejects.toThrow(message)
  expect(mkdir).not.toHaveBeenCalled()
  expect(writeFile).not.toHaveBeenCalled()
  expect(spawn).not.toHaveBeenCalled()
  expect(fetch).not.toHaveBeenCalled()
})
it('writes the one-time hash before restarting with only the hash in the command environment', async () => {
  await script.configureWallet(hash)
  expect(mkdir).toHaveBeenCalledExactlyOnceWith('/tmp/gq-e2e', { recursive: true, mode: 0o700 })
  expect(writeFile).toHaveBeenCalledExactlyOnceWith('/tmp/gq-e2e/wallet-token-sha256', hash + '\n', { mode: 0o600 })
  expect(spawn).toHaveBeenCalledExactlyOnceWith('restart-wallet', expect.objectContaining({ shell: true, stdio: 'ignore', env: expect.objectContaining({ GQGATE_TOKEN_SHA256: hash }) }))
  expect(vi.mocked(writeFile).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(spawn).mock.invocationCallOrder[0]!)
  expect(vi.mocked(spawn).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(fetch).mock.invocationCallOrder[0]!)
  expect(fetch).toHaveBeenCalledExactlyOnceWith('http://localhost:8081/actuator/health', expect.objectContaining({ signal: expect.any(AbortSignal) }))
})
it('honors custom hash-file and health URL settings and waits through restart outages', async () => {
  vi.stubEnv('WALLET_HASH_FILE', '/tmp/wallet-test/hash')
  vi.stubEnv('WALLET_HEALTH_URL', 'http://localhost:9001/health')
  vi.mocked(fetch).mockResolvedValueOnce({ status: 503 } as Response).mockRejectedValueOnce(new Error('Restarting')).mockResolvedValueOnce({ status: 200 } as Response)
  const pending = script.configureWallet(hash)
  await vi.advanceTimersByTimeAsync(3000)
  await pending
  expect(writeFile).toHaveBeenCalledWith('/tmp/wallet-test/hash', hash + '\n', { mode: 0o600 })
  expect(fetch).toHaveBeenCalledTimes(3)
  for (const [url] of vi.mocked(fetch).mock.calls) expect(url).toBe('http://localhost:9001/health')
})
it.each(['exit', 'error'])('does not poll health after a failed wallet command: %s', async failure => {
  vi.mocked(spawn).mockImplementation(() => {
    const child = new EventEmitter()
    queueMicrotask(() => failure === 'exit' ? child.emit('exit', 2) : child.emit('error', new Error('Cannot start command')))
    return child as ReturnType<typeof spawn>
  })
  await expect(script.configureWallet(hash)).rejects.toThrow('Wallet reconfiguration command failed')
  expect(fetch).not.toHaveBeenCalled()
})
it('times out health readiness after 120 seconds instead of continuing the E2E', async () => {
  vi.mocked(fetch).mockResolvedValue({ status: 503 } as Response)
  const outcome = script.configureWallet(hash).catch((error: Error) => error)
  await vi.advanceTimersByTimeAsync(120000)
  expect(await outcome).toEqual(new Error('Wallet health did not return 200 within 120 seconds.'))
})
it('reads roles through the GQ Gate session API, never a wallet Bearer token', async () => {
  const get = vi.fn().mockResolvedValue({ ok: () => true, status: () => 200, json: async () => [{ id: 'REGISTERED_USER' }, { id: 'ADMINISTRATOR' }] })
  expect(await script.gateUserRoleIds({ request: { get } }, 'http://localhost:5173/', 'app/id', 'user/id')).toEqual(['REGISTERED_USER', 'ADMINISTRATOR'])
  expect(get).toHaveBeenCalledExactlyOnceWith('http://localhost:5173/api/v1/applications/app%2Fid/users/user%2Fid/roles')
  get.mockResolvedValue({ ok: () => false, status: () => 409, json: vi.fn() })
  await expect(script.gateUserRoleIds({ request: { get } }, 'http://localhost:5173/', 'app', 'user')).rejects.toThrow('GQ Gate user roles -> 409')
})
it('wires registration, generation, configuration and enablement without manual credentials', () => {
  const source = readFileSync('scripts/e2e-live.mjs', 'utf8')
  expect(source.includes('WALLET_TOKEN_FILE')).toBe(false)
  expect(source.includes('walletGet')).toBe(false)
  expect(source.includes('Bearer')).toBe(false)
  expect(/getByLabel\('Credencial'\)\.fill/.test(source)).toBe(false)
  const generation = source.indexOf("getByRole('button', { name: 'Generar token' }).click()")
  const hashRead = source.indexOf("getByRole('textbox', { name: 'Hash SHA-256 del token' }).inputValue()")
  const configuration = source.indexOf('await configureWallet(hash)')
  const enablement = source.indexOf("getByRole('button', { name: 'Comprobar y habilitar' }).click()")
  expect(generation).toBeGreaterThan(0)
  expect(hashRead).toBeGreaterThan(generation)
  expect(configuration).toBeGreaterThan(hashRead)
  expect(enablement).toBeGreaterThan(configuration)
})
