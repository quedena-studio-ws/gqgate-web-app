import { chromium, expect } from '@playwright/test'
import { createServer } from 'vite'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { applications, newApplication, profile, validationErrors } from './fixtures/applications/data.mjs'

const output = new URL('../.figma-ref/actual-applications/', import.meta.url)
let references = new URL('../.figma-ref/screens/', import.meta.url)
try { await readdir(references) } catch { references = new URL('../../../.figma-ref/screens/', import.meta.url) }
const server = await createServer({ server: { host: '127.0.0.1', port: 5193, strictPort: true } })
let browser
const results = []
const runtimeErrors = []
try {
  await mkdir(new URL('comparisons/', output), { recursive: true })
  await server.listen()
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ?? '/Users/gonzaloquedena/Library/Caches/ms-playwright/chromium_headless_shell-1217/chrome-headless-shell-mac-arm64/chrome-headless-shell' })
  const referenceNames = await readdir(references)
  for (const code of ['B01', 'B02', 'B03', 'B04', 'B05', 'C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10', 'C11', 'T-Aplicación-registrada', 'T-Configuración-guardada', 'T-Credencial-reemplazada', 'T-Administración-deshabilitada']) {
    const reference = await readFile(new URL(referenceNames.find(name => name === code + '.png' || name.startsWith(code + '-')), references))
    const height = reference.readUInt32BE(20)
    const context = await browser.newContext({ viewport: { width: 1280, height }, timezoneId: 'UTC', locale: 'es-PE' })
    const page = await context.newPage()
    page.on('pageerror', error => runtimeErrors.push({ code, message: error.message }))
    let records = globalThis.structuredClone(applications)
    if (code === 'B02') records = []
    if (code === 'B05') records.push(globalThis.structuredClone(newApplication))
    if (code === 'C07') records[0].status = 'DISABLED'
    const requests = []
    await page.route('**/api/v1/**', async route => {
      const request = route.request()
      const path = new URL(request.url()).pathname.replace('/api/v1', '')
      const method = request.method()
      requests.push({ method, path })
      const json = body => route.fulfill({ status: 200, json: body })
      const reject = (status, detail, fieldErrors) => route.fulfill({ status, contentType: 'application/problem+json', body: JSON.stringify({ status, title: 'Request rejected', detail, ...(fieldErrors ? { fieldErrors } : {}) }) })
      if (path === '/profiles/me') return json(profile)
      if (path === '/authentication/csrf') return json({ headerName: 'X-XSRF-TOKEN', token: 'fidelity-csrf' })
      if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && !request.headers()['x-xsrf-token']) return reject(403, 'Missing CSRF header')
      if (path === '/applications' && method === 'GET') return json(records)
      if (path === '/applications' && method === 'POST') {
        if (code === 'B04') return reject(409, 'Application code already exists', validationErrors)
        records.push(globalThis.structuredClone(newApplication))
        return route.fulfill({ status: 201, json: newApplication })
      }
      const [, id, action] = /^\/applications\/([^/]+)(?:\/(.*))?$/.exec(path) ?? []
      const app = records.find(item => item.id === id)
      if (!app) return reject(404, 'Application not found')
      if (method === 'GET') return json(app)
      if (action === 'connection-checks') {
        app.verified = code !== 'C05'
        app.lastCheck = { status: app.verified ? 'SATISFACTORY' : 'FAILED', reason: app.verified ? null : 'Connection check failed: UNAUTHORIZED', checkedAt: '2026-12-02T09:15:00Z', roleCardinality: app.verified ? 'MULTIPLE' : null }
        return json(app)
      }
      if (action === 'administration') {
        app.status = request.postDataJSON().enabled ? 'ENABLED' : 'DISABLED'
        return json(app)
      }
      if (action === 'credential') {
        if (code === 'C11') return reject(422, 'Application connection check failed')
        app.verified = false
        return json(app)
      }
      if (method === 'PUT') {
        if (code === 'C10') return reject(400, 'Invalid application configuration', { baseUrl: 'Destino no permitido; se conserva la conexión.' })
        Object.assign(app, request.postDataJSON(), { verified: false })
        return json(app)
      }
      return reject(405, 'Unexpected request')
    })
    const selected = code === 'C08' ? records[1] : code === 'C09' ? records[2] : records[0]
    const path = ['B03', 'B04', 'T-Aplicación-registrada'].includes(code) ? '/applications/new' : code.startsWith('B') ? '/applications' : `/applications/${selected.id}${['C02', 'C10', 'T-Configuración-guardada'].includes(code) ? '/edit' : ''}`
    await page.goto('http://127.0.0.1:5193' + path)
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => document.fonts.ready)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    if (code === 'B04') {
      await page.getByLabel('Código', { exact: true }).fill('app_nomina_prod')
      await page.getByLabel('Nombre', { exact: true }).fill('Portal Nómina (pruebas)')
      await page.getByLabel('Dirección base').fill('http://localhost:8080/admin')
      await page.getByLabel('Credencial', { exact: true }).fill('fidelity-invalid')
      await page.getByRole('button', { name: 'Registrar aplicación', exact: true }).click()
      await expect(page.getByText(validationErrors.code)).toBeVisible()
      await page.getByLabel('Credencial', { exact: true }).fill('')
    }
    if (['C03', 'C11'].includes(code)) {
      await page.getByRole('button', { name: 'Reemplazar credencial', exact: true }).click()
      if (code === 'C11') {
        await page.getByLabel('Nueva credencial').fill('fidelity-bad')
        await page.getByRole('button', { name: 'Verificar y reemplazar' }).click()
        await expect(page.getByRole('dialog', { name: 'No se reemplazó la credencial' })).toBeVisible()
      }
    }
    if (['C04', 'C05'].includes(code)) {
      await page.getByRole('button', { name: 'Comprobar conexión' }).click()
      await expect(page.getByText(code === 'C04' ? 'Comprobación correcta' : 'Comprobación con falla', { exact: true })).toBeVisible()
    }
    if (code === 'C06') await page.getByRole('button', { name: 'Deshabilitar administración', exact: true }).click()
    if (code === 'C10') {
      await page.getByLabel('Dirección base').fill('https://destino-no-permitido.example/admin')
      await page.getByRole('button', { name: 'Guardar configuración' }).click()
      await expect(page.getByText('Destino no permitido; se conserva la conexión.')).toBeVisible()
    }
    if (code === 'T-Aplicación-registrada') {
      await page.getByLabel('Código', { exact: true }).fill(newApplication.code)
      await page.getByLabel('Nombre', { exact: true }).fill(newApplication.name)
      await page.getByLabel('Dirección base').fill(newApplication.baseUrl)
      await page.getByLabel('Credencial', { exact: true }).fill('fidelity-new')
      await page.getByRole('button', { name: 'Registrar aplicación', exact: true }).click()
      await expect(page.getByText('Aplicación registrada', { exact: true })).toBeVisible()
      await expect(page.getByText('Portal Clientes', { exact: true })).toBeVisible()
    }
    if (code === 'T-Configuración-guardada') {
      await page.getByRole('button', { name: 'Guardar configuración' }).click()
      await expect(page.getByText('Configuración guardada', { exact: true })).toBeVisible()
      await expect(page.getByText('Configurada', { exact: true })).toBeVisible()
    }
    if (code === 'T-Credencial-reemplazada') {
      await page.getByRole('button', { name: 'Reemplazar credencial', exact: true }).click()
      await page.getByLabel('Nueva credencial').fill('fidelity-replacement')
      await page.getByRole('button', { name: 'Verificar y reemplazar' }).click()
      await expect(page.getByText('Credencial reemplazada', { exact: true })).toBeVisible()
      await expect(page.getByRole('dialog')).toHaveCount(0)
    }
    if (code === 'T-Administración-deshabilitada') {
      await page.getByRole('button', { name: 'Deshabilitar administración', exact: true }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Deshabilitar administración' }).click()
      await expect(page.getByText('Administración deshabilitada', { exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Comprobar y habilitar' })).toBeVisible()
    }
    if (await page.getByRole('dialog').count()) await page.getByRole('dialog').getByRole('heading').click()
    else await page.getByRole('heading', { level: 1 }).click()
    const fonts = await page.evaluate(() => Array.from(document.fonts).map(font => ({ family: font.family, status: font.status })))
    const actualPath = new URL(code + '.png', output)
    await page.screenshot({ path: fileURLToPath(actualPath), fullPage: true })
    const actual = await readFile(actualPath)
    const comparison = await context.newPage()
    await comparison.setContent(`<body style="margin:0;background:#ddd"><div style="display:flex;align-items:start"><img id="reference" style="width:640px" src="data:image/png;base64,${reference.toString('base64')}"><img id="actual" style="width:640px" src="data:image/png;base64,${actual.toString('base64')}"></div></body>`)
    await comparison.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
    const metrics = await comparison.evaluate(() => {
      const a = document.querySelector('#reference'), b = document.querySelector('#actual')
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(a.naturalWidth, b.naturalWidth); canvas.height = Math.max(a.naturalHeight, b.naturalHeight)
      const ctx = canvas.getContext('2d')
      ctx.drawImage(a, 0, 0); const first = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(b, 0, 0); const second = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      let changed = 0
      for (let i = 0; i < first.length; i += 4) if (Math.max(...[0, 1, 2, 3].map(c => Math.abs(first[i + c] - second[i + c]))) > 24) changed++
      return { reference: [a.naturalWidth, a.naturalHeight], actual: [b.naturalWidth, b.naturalHeight], changedPixelPercent: Number((changed / (canvas.width * canvas.height) * 100).toFixed(2)) }
    })
    await comparison.setViewportSize({ width: 1280, height: Math.ceil(Math.max(height, actual.readUInt32BE(20)) / 2) })
    await comparison.screenshot({ path: fileURLToPath(new URL(`comparisons/${code}.png`, output)), fullPage: true })
    results.push({ code, ...metrics, fonts, requests })
    console.log(`${code}: screenshot + side-by-side saved; pixel delta ${metrics.changedPixelPercent}%`)
    if (code === 'T-Administración-deshabilitada') {
      await page.getByRole('button', { name: 'Comprobar y habilitar' }).click()
      await expect(page.getByText('Conectada', { exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Comprobar conexión' })).toBeVisible()
      if (requests.filter(request => request.path.endsWith('/administration')).length !== 2) throw new Error('Disable and atomic enable must each use one administration request')
      if (requests.some(request => request.path.endsWith('/connection-checks'))) throw new Error('Atomic enable must not issue a redundant check')
    }
    await context.close()
  }
  await writeFile(new URL('report.json', output), JSON.stringify({ results, runtimeErrors }, null, 2) + '\n')
  if (runtimeErrors.length) throw new Error(JSON.stringify(runtimeErrors))
  console.log(`${results.length} screens captured; no browser runtime errors. Pixel deltas are evidence, not fidelity approval.`)
} finally {
  await browser?.close()
  await server.close()
}
