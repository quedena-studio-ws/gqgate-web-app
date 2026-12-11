import { chromium, expect } from '@playwright/test'
import { preview } from 'vite'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const fixture = JSON.parse(await readFile(new URL('./fixtures/audit/events.json', import.meta.url), 'utf8'))
const output = new URL('../.figma-ref/actual-audit/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4175, strictPort: true }, build: { outDir: 'dist' } })
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ?? '/Users/gonzaloquedena/Library/Caches/ms-playwright/chromium_headless_shell-1217/chrome-headless-shell-mac-arm64/chrome-headless-shell' })
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  await page.clock.setFixedTime(new Date('2026-12-02T12:00:00Z'))
  const requests = []
  const events = fixture.rows.map((row, index) => ({
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    eventId: `10000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    occurredAt: row.occurredAt, actorId: fixture.actors[row.actor],
    sourceContext: row.action.startsWith('APPLICATION_') ? 'applications' : 'assignments',
    action: row.action, result: row.result, applicationId: fixture.applications[row.application].id,
    remoteUserId: row.remoteUserId, remoteRoleId: row.remoteRoleId,
    correlationId: `20000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`, detail: null,
  }))
  await page.route('**/api/v1/**', async route => {
    const url = new URL(route.request().url())
    let body
    if (url.pathname.endsWith('/profiles/me')) body = { holderId: fixture.actors[0], firstName: 'Elena', lastName: 'Morales', countryCode: 'PE', roles: ['ADMINISTRATOR'] }
    else if (url.pathname.endsWith('/applications')) body = fixture.applications
    else if (url.pathname.endsWith('/audit-events')) {
      requests.push(url.searchParams)
      let content = events.filter(event => ['actorId', 'applicationId', 'action', 'result'].every(key => !url.searchParams.get(key) || event[key] === url.searchParams.get(key)))
      const from = url.searchParams.get('from')
      const to = url.searchParams.get('to')
      content = content.filter(event => (!from || event.occurredAt >= from) && (!to || event.occurredAt <= to))
      body = { content, page: Number(url.searchParams.get('page') ?? 0), size: Number(url.searchParams.get('size') ?? 8), totalElements: content.length ? 18 : 0, totalPages: content.length ? 3 : 0 }
    } else throw new Error('Unexpected API request: ' + url.pathname)
    await route.fulfill({ json: body })
  })
  async function ready() { await page.waitForLoadState('networkidle'); await page.evaluate(() => document.fonts.ready) }
  async function capture(code) {
    await ready()
    await page.screenshot({ path: fileURLToPath(new URL(code + '.png', output)), fullPage: false })
    console.log(code + ': saved at 1280px')
  }
  await page.goto('http://127.0.0.1:4175/audit?from=2026-11-26T00%3A00%3A00Z&to=2026-12-02T23%3A59%3A59Z')
  await expect(page.getByRole('list', { name: 'Eventos de auditoría' })).toBeVisible()
  await expect(page.getByRole('link', { name: /20000000/ }).first()).toHaveAttribute('href', /access-changes\/20000000/)
  await page.setViewportSize({ width: 1280, height: 1041 })
  await capture('G01')
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('http://127.0.0.1:4175/audit?from=2026-10-01T00%3A00%3A00Z&to=2026-10-31T23%3A59%3A59Z&applicationId=' + fixture.applications[0].id)
  await expect(page.getByText('No hay eventos en este periodo')).toBeVisible()
  await capture('G02')
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  await expect(page.getByRole('list', { name: 'Eventos de auditoría' })).toBeVisible()
  for (const [code, label] of [['G03', 'Actor'], ['G04', 'Aplicación'], ['G05', 'Tipo de operación'], ['G06', 'Resultado'], ['G07', 'Fecha']]) {
    if (code === 'G07') {
      await page.goto('http://127.0.0.1:4175/audit?from=2026-10-01T00%3A00%3A00Z&to=2026-10-31T23%3A59%3A59Z')
      await expect(page.getByText('No hay eventos en este periodo')).toBeVisible()
    }
    await page.getByRole('button', { name: new RegExp('^' + label + ':') }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await capture(code)
    await page.getByRole('button', { name: 'Cerrar', exact: true }).click()
  }
  await page.getByRole('button', { name: /^Resultado:/ }).click()
  await page.getByRole('button', { name: 'Rechazada', exact: true }).click()
  await expect(page).toHaveURL(/result=REJECTED/)
  await expect.poll(() => requests.at(-1)?.get('result')).toBe('REJECTED')
  await expect(page.getByText('No hay eventos en este periodo')).toBeVisible()
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(8)
  console.log('Functional checks: list, empty, clear, five selectors, apply, URL and API mapping passed')
  const references = ['G01-Historial.png', 'G02-Historial-sin-resultados.png', 'G03-Actor-selector.png', 'G04-Aplicación-selector.png', 'G05-Acción-selector.png', 'G06-Resultado-selector.png', 'G07-Fecha-selector.png']
  const comparison = await browser.newPage()
  const metrics = []
  for (const reference of references) {
    const code = reference.slice(0, 3)
    const expected = await readFile(new URL('../../../.figma-ref/screens/' + reference, import.meta.url))
    const actual = await readFile(new URL(code + '.png', output))
    const width = expected.readUInt32BE(16)
    const height = expected.readUInt32BE(20)
    await comparison.setViewportSize({ width: width * 2, height })
    await comparison.setContent(`<body style="margin:0;display:flex"><img width="${width}" height="${height}" src="data:image/png;base64,${expected.toString('base64')}"><img width="${width}" height="${height}" src="data:image/png;base64,${actual.toString('base64')}"></body>`)
    await comparison.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
    const difference = await comparison.evaluate(() => {
      const images = [...document.images]
      const pixels = images.map(img => {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const context = canvas.getContext('2d')
        context.drawImage(img, 0, 0)
        return context.getImageData(0, 0, canvas.width, canvas.height).data
      })
      if (pixels[0].length !== pixels[1].length) throw new Error('Screenshot dimensions differ')
      let changed = 0
      let absolute = 0
      for (let index = 0; index < pixels[0].length; index += 4) {
        const delta = [0, 1, 2].map(channel => Math.abs(pixels[0][index + channel] - pixels[1][index + channel]))
        absolute += delta.reduce((sum, value) => sum + value, 0)
        if (Math.max(...delta) > 24) changed++
      }
      return { changedPixelsPercent: Number((100 * changed / (pixels[0].length / 4)).toFixed(2)), meanAbsoluteChannelError: Number((absolute / (pixels[0].length / 4 * 3)).toFixed(2)) }
    })
    metrics.push({ code, ...difference })
    await comparison.screenshot({ path: fileURLToPath(new URL(code + '-comparison.png', output)) })
    console.log(code + ' comparison: ' + JSON.stringify(difference))
  }
  await writeFile(new URL('comparison.json', output), JSON.stringify(metrics, null, 2) + '\n')
} finally {
  await browser?.close()
  await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()))
}
