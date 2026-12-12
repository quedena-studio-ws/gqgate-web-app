import { chromium, expect } from '@playwright/test'
import { Buffer } from 'node:buffer'
import { createServer } from 'vite'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { applications, operation, profile, roles, scenario, treasuryRoles, treasuryUsers, users } from './fixtures/assignments/data.mjs'

const output = new URL('../.figma-ref/actual-assignments/', import.meta.url)
const references = new URL('../../../.figma-ref/screens/', import.meta.url)
const referenceFiles = await readdir(references)
await mkdir(output, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5184, strictPort: true }, logLevel: 'error' })
let browser
const results = []
try {
  await server.listen()
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ?? '/Users/gonzaloquedena/Library/Caches/ms-playwright/chromium_headless_shell-1217/chrome-headless-shell-mac-arm64/chrome-headless-shell' })
  const codes = [...Array.from({ length: 6 }, (_, i) => `D${String(i + 1).padStart(2, '0')}`), ...Array.from({ length: 13 }, (_, i) => `E${String(i + 1).padStart(2, '0')}`), ...Array.from({ length: 5 }, (_, i) => `F${String(i + 1).padStart(2, '0')}`)]
  for (const code of codes) {
    const referenceName = referenceFiles.find(name => name.startsWith(code + '-'))
    if (!referenceName) throw new Error('Missing reference ' + code)
    const reference = await readFile(new URL(referenceName, references))
    const height = reference.readUInt32BE(20)
    const page = await browser.newPage({ viewport: { width: 1280, height }, timezoneId: 'UTC' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const fixture = scenario(code)
    let currentRoles = [...fixture.currentRoles]
    let change = fixture.operation
    const writes = []
    await page.route('**/api/v1/**', async route => {
      const request = route.request(); const url = new URL(request.url()); const path = url.pathname.replace('/api/v1', '')
      const json = (body, status = 200) => route.fulfill({ status, contentType: status >= 400 ? 'application/problem+json' : 'application/json', body: JSON.stringify(body) })
      if (path === '/profiles/me') return json(profile)
      if (path === '/authentication/csrf') return json({ headerName: 'X-XSRF-TOKEN', token: 'fixture-csrf' })
      if (path === '/applications') return json(Object.values(applications))
      if (/^\/applications\/[^/]+$/.test(path)) return json(applications[fixture.applicationId])
      if (/\/users$/.test(path)) {
        if (code === 'D03') return json({ title: 'Gateway timeout', detail: 'The target application timed out' }, 504)
        const directory = fixture.applicationId === 'tesoreria' ? treasuryUsers : users
        const query = url.searchParams.get('query')?.toLowerCase() ?? ''
        const filtered = query ? directory.filter(user => Object.values(user).some(value => value.toLowerCase().includes(query))) : directory
        return json({ content: filtered, page: Number(url.searchParams.get('page') ?? 0), size: Number(url.searchParams.get('size') ?? 8), totalElements: query ? filtered.length : fixture.applicationId === 'tesoreria' ? 9 : 14, totalPages: query ? filtered.length ? 1 : 0 : 2 })
      }
      if (/\/users\/[^/]+\/roles$/.test(path)) return json(currentRoles)
      if (/\/roles$/.test(path)) return json(fixture.applicationId === 'tesoreria' ? treasuryRoles : roles)
      if (path.endsWith('/reconciliations')) {
        writes.push(path)
        const verification = code === 'F03' ? 'DIFFERENT' : code === 'F04' ? 'UNVERIFIABLE' : 'VERIFIED_DESIRED'
        change = { ...change, verification, observedAt: '2026-12-02T11:58:00Z' }
        return json(change)
      }
      if (path === '/access-changes' && request.method() === 'POST') {
        if (!request.headers()['idempotency-key']) throw new Error('Missing Idempotency-Key')
        writes.push(path)
        const payload = request.postDataJSON()
        if (code === 'E09') return json({ title: 'Unprocessable Entity', detail: 'No se envió la solicitud: Gestor Tesorería admite un solo rol por usuario y asignar auditor_tesoreria reemplazaría operador_tesoreria. Retira primero el rol actual. No cambió ninguna asignación.' }, 422)
        if (code === 'E11' && writes.length > 1) return json({ title: 'Conflict', detail: 'Conflicto: esta clave identifica una solicitud con otros datos. No se envió otra modificación.' }, 409)
        const rejected = ['E05', 'E10'].includes(code)
        change = operation({ ...payload, id: 'op_7421d', status: rejected ? 'REJECTED' : 'CONFIRMED', confirmed: !rejected, unresolved: false, reason: code === 'E10' ? 'El rol es obligatorio para este usuario.' : rejected ? 'El rol no está disponible para este usuario.' : null, createdAt: '2026-12-02T11:19:00Z', updatedAt: '2026-12-02T11:20:00Z' })
        if (!rejected) currentRoles = payload.action === 'ASSIGN' ? [...currentRoles, (fixture.applicationId === 'tesoreria' ? treasuryRoles : roles).find(role => role.id === payload.roleId)] : currentRoles.filter(role => role.id !== payload.roleId)
        return json(change, 201)
      }
      if (path.startsWith('/access-changes/')) return json(change)
      if (path === '/access-changes') return json({ content: [change], page: 0, size: 20, totalElements: 1, totalPages: 1 })
      throw new Error('Unhandled fixture endpoint ' + path)
    })
    const path = code === 'D06' ? '/scripts/fixtures/assignments/selector.html' : code.startsWith('F') ? `/access-changes/${change.id}` : code.startsWith('D') ? `/applications/${fixture.applicationId}/${code === 'D04' ? 'roles' : 'users'}` : `/applications/${fixture.applicationId}/users/${fixture.userId}`
    await page.goto('http://127.0.0.1:5184' + path)
    await page.waitForLoadState('networkidle'); await page.evaluate(() => document.fonts.ready)
    if (code === 'D02') { await page.getByRole('textbox', { name: 'Buscar usuarios' }).fill('Zambrano'); await page.getByRole('heading', { name: 'No hay usuarios que coincidan' }).waitFor() }
    // D06 mounts the real selector in an isolated design fixture, never enabling product filtering.
    if (code === 'D06') await page.addStyleTag({ content: '[data-testid="modal-scrim"] { background: #f1f5f9; }' })
    if (code.startsWith('E') && !['E06', 'E12'].includes(code)) {
      if (['E03', 'E07', 'E10'].includes(code)) await page.getByRole('button', { name: code === 'E10' ? 'Retirar auditor_lectura' : 'Retirar revisor_nomina', exact: true }).click()
      else {
        await page.getByRole('button', { name: 'Rol disponible', exact: true }).click()
        await page.getByRole('button', { name: fixture.applicationId === 'tesoreria' ? 'auditor_tesoreria' : 'operador_altas', exact: true }).click()
        if (!['E01', 'E08'].includes(code)) await page.getByRole('button', { name: 'Asignar rol', exact: true }).click()
      }
      if (!['E01', 'E02', 'E03', 'E08'].includes(code)) {
        await page.getByRole('dialog').getByRole('button', { name: ['E07', 'E10'].includes(code) ? 'Retirar rol' : 'Enviar solicitud', exact: true }).click()
        await page.getByRole('dialog').waitFor({ state: 'hidden' }); await page.waitForLoadState('networkidle')
      }
      if (code === 'E11') {
        await page.getByRole('button', { name: 'Rol disponible', exact: true }).click(); await page.getByRole('button', { name: 'soporte_nomina', exact: true }).click(); await page.getByRole('button', { name: 'Asignar rol', exact: true }).click(); await page.getByRole('button', { name: 'Enviar solicitud', exact: true }).click(); await page.getByRole('alert').waitFor()
      }
    }
    if (code === 'E12') { await page.getByRole('button', { name: 'Rol disponible', exact: true }).click() }
    if (['E02', 'E03', 'E12'].includes(code)) await page.addStyleTag({ content: '[data-testid="modal-scrim"] { background: #f1f5f9; }' })
    if (['F02', 'F03', 'F04'].includes(code)) { await page.getByRole('button', { name: 'Verificar estado actual' }).click(); await page.getByText('Verificación del estado actual', { exact: true }).waitFor(); await page.getByRole('button', { name: 'Verificar de nuevo' }).waitFor({ state: 'visible' }) }
    if (['F02', 'F03', 'F04'].includes(code)) await expect(page.getByRole('button', { name: 'Verificar de nuevo' })).toBeEnabled()
    const toastCode = code === 'E04' ? 'T-Rol-asignado' : code === 'E07' ? 'T-Rol-retirado' : code === 'F02' ? 'T-Estado-verificado' : null
    if (toastCode) {
      const toastTitle = code === 'E04' ? 'Rol asignado' : code === 'E07' ? 'Rol retirado' : 'Estado verificado'
      await expect(page.locator('[aria-live]').getByText(toastTitle, { exact: true })).toBeVisible()
      const toastReference = await readFile(new URL(toastCode + '.png', references))
      await page.setViewportSize({ width: 1280, height: toastReference.readUInt32BE(20) })
      const style = await page.addStyleTag({ content: '#app > :not([aria-live]) { visibility: hidden; } body { background: #f5f5f5; }' })
      await page.screenshot({ path: fileURLToPath(new URL(toastCode + '.png', output)), animations: 'disabled' })
      await style.evaluate(node => node.remove())
      await page.setViewportSize({ width: 1280, height })
    }
    for (const close of await page.getByRole('button', { name: 'Cerrar notificación' }).all()) await close.click()
    if (code.startsWith('F') && writes.some(path => path === '/access-changes')) throw new Error('Reconciliation resent a mutation')
    if (errors.length) throw new Error(code + ': ' + errors.join('; '))
    const actual = await page.screenshot({ path: fileURLToPath(new URL(code + '.png', output)), animations: 'disabled' })
    const comparison = await page.evaluate(async ({ expected, actual }) => {
      async function load(source) { const image = new globalThis.Image(); image.src = 'data:image/png;base64,' + source; await image.decode(); return image }
      const [left, right] = await Promise.all([load(expected), load(actual)])
      const canvas = document.createElement('canvas'); canvas.width = left.width; canvas.height = left.height
      const context = canvas.getContext('2d'); context.drawImage(left, 0, 0); const a = context.getImageData(0, 0, canvas.width, canvas.height).data; context.drawImage(right, 0, 0); const b = context.getImageData(0, 0, canvas.width, canvas.height).data
      let different = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 24) different++
      canvas.width *= 2; context.drawImage(left, 0, 0); context.drawImage(right, left.width, 0)
      return { differentPixelsPercent: Number((different / (left.width * left.height) * 100).toFixed(2)), sideBySide: canvas.toDataURL('image/png').split(',')[1] }
    }, { expected: reference.toString('base64'), actual: actual.toString('base64') })
    await writeFile(new URL(code + '-comparison.png', output), Buffer.from(comparison.sideBySide, 'base64'))
    results.push({ code, reference: referenceName, differentPixelsPercent: comparison.differentPixelsPercent, fixtureOnly: code === 'D06', loadedFontFamilies: await page.evaluate(() => [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family)), requests: writes })
    console.log(`${code}: screenshot + comparison saved (${comparison.differentPixelsPercent}% pixels differ)`)
    await page.close()
  }
  await writeFile(new URL('report.json', output), JSON.stringify({ note: 'Pixel difference is diagnostic, not a passing fidelity threshold. D06 is a noninteractive design-only preview; shipped filter is disabled.', screens: results }, null, 2))
  console.log(`${results.length} D/E/F screens + 3 toast screenshots captured; no page errors; reconciliation never resent changes.`)
} finally { await browser?.close(); await server.close() }
