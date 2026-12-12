import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const base = 'http://127.0.0.1:5182'
const root = fileURLToPath(new URL('../', import.meta.url))
const output = new URL('../.figma-ref/actual-iam/', import.meta.url)
const profile = JSON.parse(await readFile(new URL('./fixtures/iam/profile.json', import.meta.url), 'utf8'))
await mkdir(output, { recursive: true })
let logs = ''
const server = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', '5182', '--strictPort'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], detached: true })
server.stdout.on('data', chunk => { logs += chunk })
server.stderr.on('data', chunk => { logs += chunk })
let browser
const captured = []
try {
 let ready = false
 for (let attempt = 0; attempt < 100; attempt++) {
  if (server.exitCode !== null) throw new Error('Vite exited: ' + logs)
  try { const response = await globalThis.fetch(base); if (response.ok) { ready = true; break } } catch { /* Vite is starting. */ }
  await new Promise(resolve => setTimeout(resolve, 100))
 }
 if (!ready) throw new Error('Vite did not start: ' + logs)
 let executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
 if (!executablePath) {
  try { await access(chromium.executablePath()) } catch { executablePath = '/Users/gonzaloquedena/Library/Caches/ms-playwright/chromium_headless_shell-1217/chrome-headless-shell-mac-arm64/chrome-headless-shell' }
 }
 browser = await chromium.launch({ executablePath })
 const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
 const runtimeErrors = []
 page.on('pageerror', error => runtimeErrors.push(error.message))
 let signedIn = false
 let rejectLogin = true
 let validation = false
 let stored = { ...profile }
 let csrfCount = 0
 let currentCsrf = ''
 const unexpected = []
 await page.route('**/api/v1/**', async route => {
  const request = route.request()
  const path = new URL(request.url()).pathname.replace('/api/v1', '')
  const method = request.method()
  const reply = (status, body) => route.fulfill({ status, contentType: 'application/json', body: body === undefined ? undefined : JSON.stringify(body) })
  if (path === '/authentication/csrf') { currentCsrf = 'fixture-' + ++csrfCount; return reply(200, { headerName: 'X-XSRF-TOKEN', token: currentCsrf }) }
  if (['POST', 'PUT'].includes(method)) assert.equal(request.headers()['x-xsrf-token'], currentCsrf, 'unsafe request must carry fresh CSRF')
  if (path === '/authentication/sign-in') {
   if (rejectLogin) return reply(401, { title: 'Unauthorized', detail: 'Do not expose backend credential details' })
   signedIn = true; currentCsrf = ''
   return reply(200, { id: profile.holderId, email: 'elena.morales@quedena.studio', roles: profile.roles })
  }
  if (path === '/authentication/sign-out') { signedIn = false; currentCsrf = ''; return reply(204) }
  if (path === '/profiles/me') {
   if (!signedIn) return reply(401, { title: 'Unauthorized', detail: 'Authentication required' })
   if (method === 'PUT') {
    if (validation) return reply(400, { title: 'Bad Request', detail: 'Invalid profile', fieldErrors: { firstName: 'Usa como máximo 150 caracteres.' } })
    const payload = request.postDataJSON()
    if (!payload.countryCode) return reply(400, { detail: 'Country code must be a valid ISO 3166-1 alpha-2 code' })
    stored = { ...stored, ...payload }
   }
   return reply(200, stored)
  }
  unexpected.push(method + ' ' + path)
  return reply(404, { detail: 'Unexpected fixture request' })
 })
 async function capture(code) {
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: fileURLToPath(new URL(code + '.png', output)), fullPage: true })
  captured.push(code)
  console.log(code + ': captured at 1280×900')
 }
 await page.goto(base + '/login?redirect=/profile')
 await page.getByRole('heading', { name: 'Iniciar sesión' }).waitFor()
 await capture('A01')
 await page.getByLabel('Correo', { exact: true }).fill('elena.morales@quedena.studio')
 await page.getByLabel('Contraseña', { exact: true }).fill('incorrecta')
 await page.getByRole('button', { name: 'Ingresar' }).click()
 await page.getByRole('alert').waitFor()
 await capture('A02')
 rejectLogin = false
 await page.getByRole('button', { name: 'Ingresar' }).click()
 await page.waitForURL(base + '/profile')
 await page.getByText('Elena Morales', { exact: true }).last().waitFor()
 await capture('A04')
 await page.getByRole('button', { name: 'Menú de perfil' }).click()
 await page.getByRole('button', { name: 'Cerrar sesión' }).waitFor()
 await capture('A03')
 await page.keyboard.press('Escape')
 await page.getByRole('link', { name: 'Editar perfil' }).click()
 await page.getByLabel('Nombres', { exact: true }).waitFor()
 await capture('A05')
 await page.getByRole('button', { name: 'País Perú' }).click()
 await page.getByRole('dialog').waitFor()
 await capture('A08')
 await page.getByLabel('Buscar país').fill('Chile')
 await page.getByRole('button', { name: 'Chile', exact: true }).click()
 await page.getByRole('button', { name: 'País Chile' }).click()
 await page.getByLabel('Buscar país').fill('Perú')
 await page.getByRole('button', { name: 'Perú', exact: true }).click()
 await page.getByRole('button', { name: 'Guardar cambios' }).click()
 await page.waitForURL(base + '/profile')
 await page.getByText('Perfil actualizado', { exact: true }).waitFor()
 await capture('T-Perfil-actualizado')
 await page.getByRole('button', { name: 'Cerrar notificación' }).click()
 assert.ok(csrfCount >= 2, 'sign-in must invalidate the previous CSRF token')
 await page.getByRole('link', { name: 'Editar perfil' }).click()
 await page.getByLabel('Nombres', { exact: true }).fill('Nombre de prueba '.repeat(11))
 validation = true
 await page.getByRole('button', { name: 'Guardar cambios' }).click()
 await page.getByText('Usa como máximo 150 caracteres.').waitFor()
 await capture('A07')
 await page.getByRole('button', { name: 'Menú de perfil' }).click()
 await page.getByRole('button', { name: 'Cerrar sesión' }).click()
 await page.waitForURL(base + '/login')
 await page.getByText('Sesión cerrada', { exact: true }).waitFor()
 await capture('T-Sesión-cerrada')
 const before = csrfCount
 await page.getByLabel('Correo', { exact: true }).fill('elena.morales@quedena.studio')
 await page.getByLabel('Contraseña', { exact: true }).fill('fixture-password')
 await page.getByRole('button', { name: 'Ingresar' }).click()
 await page.waitForURL(base + '/applications')
 assert.equal(csrfCount, before + 1, 'sign-out must invalidate the previous CSRF token')
 assert.deepEqual(runtimeErrors, [])
 assert.deepEqual(unexpected, [])
 const gaps = [
  'A06 not captured: backend rejects null country; no clear action is exposed.',
  'A04/A05 omit unavailable email; A05/A07 use separate firstName and lastName fields.',
  'A07 uses a single-line name input rather than the Figma multiline combined name.',
  'A03/A08 references isolate components; captures retain the real shell/page and modal scrim.',
  'A08 offers all 249 ISO countries with Spanish names and search, not only Peru/Chile.',
  'Sign-out shared toast lacks reference description and uses success rather than info tone.',
  'A07 fieldErrors fixture exercises supported future responses; current backend returns detail-only errors.'
 ]
 const references = {
  A01: 'A01-Iniciar-sesión', A02: 'A02-Iniciar-sesión-error-genérico', A03: 'A03-Menú-de-perfil',
  A04: 'A04-Mi-perfil', A05: 'A05-Editar-perfil', A07: 'A07-Editar-perfil-validación', A08: 'A08-País-selector',
  'T-Perfil-actualizado': 'T-Perfil-actualizado', 'T-Sesión-cerrada': 'T-Sesión-cerrada'
 }
 const comparison = await browser.newPage({ viewport: { width: 2560, height: 900 } })
 for (const code of captured) {
  const reference = await readFile(new URL('../../../.figma-ref/screens/' + references[code] + '.png', import.meta.url))
  const actual = await readFile(new URL(code + '.png', output))
  await comparison.setContent('<body style="margin:0;display:flex"><img width="1280" height="900" src="data:image/png;base64,' + reference.toString('base64') + '"/><img width="1280" height="900" src="data:image/png;base64,' + actual.toString('base64') + '"/></body>')
  await comparison.screenshot({ path: fileURLToPath(new URL('compare-' + code + '.png', output)) })
 }
 await writeFile(new URL('report.json', output), JSON.stringify({ captured, gaps, runtimeErrors, unexpected, csrfCount }, null, 2) + '\n')
 console.log('PASS: ' + captured.length + ' screenshots; login, redirect, profile save, validation, country selection, sign-out and CSRF lifecycle verified.')
 gaps.forEach(gap => console.log('GAP: ' + gap))
} finally {
 if (browser) await browser.close()
 try { process.kill(-server.pid, 'SIGTERM') } catch (error) { if (error.code !== 'ESRCH') { console.error(error); process.exitCode = 1 } }
}
