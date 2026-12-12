import { chromium } from '@playwright/test'
import { readFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const base = process.env.BASE_URL ?? 'http://localhost:5173'
const screens = JSON.parse(await readFile(new URL('./screens.json', import.meta.url), 'utf8'))
if (!Array.isArray(screens) || screens.some(screen => !/^[\p{L}\p{N}_-]+$/u.test(screen.name) || typeof screen.path !== 'string' || !screen.path.startsWith('/') || screen.path.startsWith('//'))) throw new Error('Invalid screen manifest')
const output = new URL('../.figma-ref/actual/', import.meta.url)
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH })
try {
 const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
 if (process.env.E2E_EMAIL && process.env.E2E_PASSWORD) {
  await page.goto(new URL('/login', base).href)
  await page.getByLabel('Correo electrónico').fill(process.env.E2E_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(process.env.E2E_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
  await page.waitForURL(url => url.pathname !== '/login')
 }
 for (const screen of screens) {
  await page.goto(new URL(screen.path, base).href)
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
  if (new URL(page.url()).pathname !== new URL(screen.path, base).pathname) throw new Error('Route redirected: ' + screen.path + '. Supply E2E_EMAIL/E2E_PASSWORD for protected screens.')
  await page.screenshot({ path: fileURLToPath(new URL(screen.name + '.png', output)), fullPage: true })
  console.log(screen.name + ': saved')
 }
} finally { await browser.close() }
