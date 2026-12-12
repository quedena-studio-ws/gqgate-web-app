// Live E2E: real UI -> gqgate-api (8080) -> qs-gqwallet-api (8081). No API mocks.
/* global fetch */
import { spawn } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, expect } from '@playwright/test'

const ADMIN = { email: 'admin@gqgate.local', password: 'E2e-Admin-Pass-2026!' }
const WALLET = 'http://localhost:8081/api/v1/gqgate'
const token = (await readFile(process.env.WALLET_TOKEN_FILE ?? '/tmp/gq-e2e/wallet-token', 'utf8')).trim()
const suffix = Date.now().toString(36)
const code = `gqwallet_local_${suffix}`
const appName = 'GQ Wallet'
const shotDir = new URL('../.figma-ref/actual-e2e/', import.meta.url)
await mkdir(shotDir, { recursive: true })

const walletGet = async path => {
  const r = await fetch(WALLET + path, { headers: { Authorization: `Bearer ${token}` } })
  if (!r.ok) throw new Error(`wallet ${path} -> ${r.status}`)
  return r.json()
}

const server = spawn('npm', ['run', 'dev', ...(process.env.E2E_PORT ? ['--', '--port', process.env.E2E_PORT, '--strictPort'] : [])], {
  detached: true,
  env: { ...process.env, NO_COLOR: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
})
const results = []
const consoleErrors = []
const badResponses = []
let browser
// Intentionally provoked: unauthenticated session probes, wrong password, baseline-role removal (409/422).
const expectedBad = [/^401 GET \/api\/v1\/profiles\/me/, /^401 POST \/api\/v1\/authentication\/sign-in/, /^(409|422) POST \/api\/v1\/applications\/[^/]+\/(users|role)/]
let n = 0

function stopServer() {
  try { process.kill(-server.pid, 'SIGTERM') } catch { /* already stopped */ }
}

async function step(name, page, fn) {
  const id = String(++n).padStart(2, '0')
  const label = `${id}-${name}`
  try {
    await fn()
    await page.screenshot({ path: fileURLToPath(new URL(`${label}.png`, shotDir)), fullPage: true })
    results.push({ step: label, ok: true })
  } catch (error) {
    results.push({ step: label, ok: false, error: String(error.message ?? error).split('\n').slice(0, 6).join(' | ') })
    try { await page.screenshot({ path: fileURLToPath(new URL(`${label}-FAILED.png`, shotDir)), fullPage: true }) } catch { /* ignore */ }
    throw error
  }
}

async function toast(page, text) {
  await expect(page.getByRole('status').filter({ hasText: text }).first()).toBeVisible({ timeout: 10000 })
}

let exitCode = 0
try {
  const base = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Vite did not start in 30 seconds')), 30000)
    server.once('error', e => { clearTimeout(timer); reject(e) })
    server.once('exit', c => { clearTimeout(timer); reject(new Error('Vite exited: ' + c)) })
    server.stderr.on('data', d => process.stderr.write(d))
    server.stdout.on('data', d => {
      const url = d.toString().match(/Local:\s+(http:\/\/localhost:\d+\/)/)?.[1]
      if (url) { clearTimeout(timer); resolve(url) }
    })
  })
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH })
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(`${m.text()} @ ${m.location().url}`) })
  page.on('pageerror', e => consoleErrors.push('pageerror: ' + e.message))
  page.on('response', r => {
    if (r.status() < 400) return
    const line = `${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`
    const expected = expectedBad.some(re => re.test(line))
    badResponses.push({ line, expected })
    if (process.env.E2E_DEBUG) r.text().then(b => console.error('DEBUG', line, JSON.stringify(r.request().headers()), b.slice(0, 300))).catch(() => {})
  })

  let appId = ''
  let changeId = ''
  let lucia = ''
  const reach = path => page.goto(base + path.replace(/^\//, ''))

  await step('login', page, async () => {
    await reach('/applications')
    await expect(page).toHaveURL(/\/login/)
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
    await page.getByLabel('Correo').fill(ADMIN.email)
    await page.getByLabel('Contraseña').fill('wrong-password-123')
    await page.getByRole('button', { name: 'Ingresar' }).click()
    const alert = page.getByRole('alert')
    await expect(alert).toBeVisible()
    const message = await alert.innerText()
    expect(message).not.toMatch(/no existe|usuario no|correo no|password|contraseña incorrecta para/i)
    await page.screenshot({ path: fileURLToPath(new URL('01-login-wrong.png', shotDir)), fullPage: true })
    await page.getByLabel('Contraseña').fill(ADMIN.password)
    await page.getByRole('button', { name: 'Ingresar' }).click()
    await expect(page).toHaveURL(/\/applications$/)
    await expect(page.getByRole('heading', { name: 'Aplicaciones', exact: true })).toBeVisible()
  })

  await step('register-application', page, async () => {
    await page.getByRole('button', { name: 'Registrar aplicación' }).first().click()
    await expect(page).toHaveURL(/\/applications\/new$/)
    await page.getByLabel('Código').fill(code)
    await page.getByLabel('Nombre', { exact: true }).fill(appName)
    await page.getByLabel('Dirección base').fill(WALLET)
    await page.getByLabel('Credencial').fill(token)
    await expect(page.getByText('STANDARD')).toBeVisible()
    await page.getByRole('button', { name: 'Registrar aplicación' }).click()
    await expect(page).toHaveURL(/\/applications(\/[0-9a-f-]{36})?$/, { timeout: 15000 })
    await toast(page, /regist/i)
    await page.goto(base + 'applications')
    const card = page.getByText(code, { exact: true })
    await expect(card).toBeVisible()
    await card.click()
    await expect(page).toHaveURL(/\/applications\/[0-9a-f-]{36}$/)
    appId = page.url().split('/').pop()
  })

  await step('connection-check-enable', page, async () => {
    await expect(page.getByRole('heading', { name: appName })).toBeVisible()
    // Applications start disabled: enable (check-and-enable is atomic), then run a plain check.
    const enable = page.getByRole('button', { name: 'Comprobar y habilitar' })
    if (await enable.isVisible()) {
      await enable.click()
      await expect(page.getByRole('button', { name: 'Comprobar y habilitar' })).toHaveCount(0, { timeout: 15000 })
    }
    await page.getByRole('button', { name: 'Comprobar conexión' }).click()
    await expect(page.getByText('Comprobación correcta')).toBeVisible({ timeout: 15000 })
    await expect(page.getByText('Los cambios de roles quedan habilitados.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Deshabilitar administración' }).first()).toBeVisible()
  })

  await step('users-and-roles', page, async () => {
    await page.getByRole('tab', { name: 'Usuarios' }).click()
    await expect(page).toHaveURL(/\/users$/)
    for (const email of ['lucia.fernandez@gqwallet.test', 'mateo.navarro@gqwallet.test', 'camila.ortega@gqwallet.test'])
      await expect(page.getByText(email, { exact: true })).toBeVisible({ timeout: 15000 })
    await page.screenshot({ path: fileURLToPath(new URL('04-users-list.png', shotDir)), fullPage: true })
    await page.getByLabel('Buscar usuarios').fill('lucia')
    await expect(page.getByText('mateo.navarro@gqwallet.test')).toHaveCount(0, { timeout: 10000 })
    await expect(page.getByText('lucia.fernandez@gqwallet.test', { exact: true })).toBeVisible()
    await page.screenshot({ path: fileURLToPath(new URL('04-users-search.png', shotDir)), fullPage: true })
    await page.getByRole('tab', { name: 'Roles' }).click()
    await expect(page).toHaveURL(/\/roles$/)
    await expect(page.getByText(/REGISTERED_USER|Registered user/).first()).toBeVisible()
    await expect(page.getByText(/ADMINISTRATOR|Administrator/).first()).toBeVisible()
  })

  const gotoLucia = async () => {
    await reach(`/applications/${appId}/users`)
    await page.getByLabel('Buscar usuarios').fill('lucia')
    await page.getByRole('link', { name: /Ver asignaciones/ }).click()
    await expect(page).toHaveURL(/\/users\/[^/]+$/)
    lucia = decodeURIComponent(new URL(page.url()).pathname.split('/').pop())
    await expect(page.getByLabel('Roles actuales').or(page.getByText('Roles actuales')).first()).toBeVisible({ timeout: 15000 })
  }
  const walletRoles = async () => (await walletGet(`/users/${lucia}/roles`)).map(r => r.id)

  await step('assign-administrator', page, async () => {
    await gotoLucia()
    await page.getByRole('button', { name: /Rol disponible|Seleccionar|Elige/ }).first().click()
    await page.getByRole('dialog').getByRole('button', { name: /Administrator|ADMINISTRATOR/ }).click()
    await page.getByRole('button', { name: 'Asignar rol' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Enviar solicitud' }).click()
    await expect(page.getByText('CONFIRMED').or(page.getByText(/Confirmad/)).first()).toBeVisible({ timeout: 20000 })
    await toast(page, 'Rol asignado')
    await expect(page.getByRole('button', { name: 'Retirar ADMINISTRATOR' })).toBeVisible({ timeout: 15000 })
    expect(await walletRoles()).toContain('ADMINISTRATOR')
  })

  await step('access-change-detail', page, async () => {
    const link = page.getByRole('link', { name: /Ver en el historial|Ver operación/ })
    await link.click()
    await expect(page).toHaveURL(/\/access-changes\/[^/]+$/)
    changeId = page.url().split('/').pop()
    await expect(page.getByText(/CONFIRMED|Confirmad/).first()).toBeVisible()
    const verify = page.getByRole('button', { name: /Verificar/ })
    if (await verify.count()) {
      await verify.first().click()
      await expect(page.getByText('Verificación del estado actual')).toBeVisible({ timeout: 15000 })
    } else {
      // CONFIRMED changes are not unresolved; the UI offers no reconciliation (documented in assignments README).
      await expect(page.getByText('Verificación del estado actual')).toHaveCount(0)
    }
  })

  await step('remove-administrator', page, async () => {
    await gotoLucia()
    await page.getByRole('button', { name: 'Retirar ADMINISTRATOR' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Retirar rol' }).click()
    await toast(page, 'Rol retirado')
    await expect(page.getByRole('button', { name: 'Retirar ADMINISTRATOR' })).toHaveCount(0, { timeout: 15000 })
    expect(await walletRoles()).not.toContain('ADMINISTRATOR')
  })

  await step('remove-baseline-rejected', page, async () => {
    await page.getByRole('button', { name: 'Retirar REGISTERED_USER' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Retirar rol' }).click()
    await expect(page.getByText(/rechaz|REJECTED|no se pudo|conflicto/i).first()).toBeVisible({ timeout: 20000 })
    expect(await walletRoles()).toContain('REGISTERED_USER')
  })

  await step('audit', page, async () => {
    await reach('/audit')
    await expect(page.getByRole('heading', { name: 'Auditoría' })).toBeVisible()
    await expect(page.getByRole('list', { name: 'Eventos de auditoría' }).getByRole('listitem').first()).toBeVisible({ timeout: 15000 })
    // Option labels are application names only (repeated runs create same-named apps), so try each match
    // until the URL carries this run's application id.
    const optionName = new RegExp(appName)
    await page.getByRole('button', { name: /^Aplicación:/ }).click()
    const total = await page.getByRole('dialog', { name: 'Aplicación' }).getByRole('button', { name: optionName }).count()
    expect(total).toBeGreaterThan(0)
    let matched = false
    for (let i = 0; i < total && !matched; i++) {
      await page.getByRole('dialog', { name: 'Aplicación' }).getByRole('button', { name: optionName }).nth(i).click()
      await expect(page).toHaveURL(/applicationId=[0-9a-f-]{36}/)
      matched = page.url().includes(`applicationId=${appId}`)
      if (!matched) await page.getByRole('button', { name: /^Aplicación:/ }).click()
    }
    expect(matched).toBe(true)
    await expect(page.getByRole('list', { name: 'Eventos de auditoría' }).getByRole('listitem').first()).toBeVisible({ timeout: 15000 })
    // Assert this run's operations once the list is scoped to its application (unfiltered page 1 accumulates other runs).
    // Audit delivery goes through gqgate-api's asynchronous Outbox relay: reload (bounded) until this run's events arrive.
    await expect(async () => {
      await page.reload()
      await expect(page.getByText(/ADMINISTRATOR/).first()).toBeVisible({ timeout: 2000 })
    }).toPass({ timeout: 45000, intervals: [2000, 3000, 5000] })
  })

  await step('profile-signout', page, async () => {
    await page.getByRole('button', { name: 'Menú de perfil' }).click()
    await page.getByRole('button', { name: 'Mi perfil', exact: true }).click()
    await expect(page).toHaveURL(/\/profile$/)
    await expect(page.getByRole('heading').first()).toBeVisible()
    await page.screenshot({ path: fileURLToPath(new URL('09-profile.png', shotDir)), fullPage: true })
    await page.getByRole('button', { name: 'Menú de perfil' }).click()
    await page.getByRole('button', { name: 'Cerrar sesión' }).click()
    await expect(page).toHaveURL(/\/login/)
    await toast(page, 'Sesión cerrada')
    await reach('/applications')
    await expect(page).toHaveURL(/\/login/)
  })
  void changeId
} catch (error) {
  exitCode = 1
  console.error('\nFAILED:', error.message)
} finally {
  if (browser) await browser.close()
  stopServer()
}

console.log('\nSTEP | RESULT')
for (const r of results) console.log(`${r.step} | ${r.ok ? 'PASS' : 'FAIL ' + r.error}`)
const unexpected = badResponses.filter(r => !r.expected)
console.log(`\nConsole errors: ${consoleErrors.length}`)
for (const e of consoleErrors) console.log('  ' + e)
console.log(`Failed responses: ${badResponses.length} (unexpected ${unexpected.length})`)
for (const r of badResponses) console.log(`  ${r.expected ? '[expected]' : '[UNEXPECTED]'} ${r.line}`)
if (results.length < 10 || results.some(r => !r.ok) || unexpected.length) exitCode = 1
console.log(`\nExit code: ${exitCode}`)
process.exit(exitCode)
