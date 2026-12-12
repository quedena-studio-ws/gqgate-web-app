import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, expect } from '@playwright/test'

const server = spawn('npm', ['run', 'dev'], {
  detached: true,
  env: { ...process.env, NO_COLOR: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
})
let browser
try {
  const base = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Vite did not start in 15 seconds')), 15000)
    server.once('error', error => { clearTimeout(timer); reject(error) })
    server.once('exit', code => { clearTimeout(timer); reject(new Error('Vite exited: ' + code)) })
    server.stderr.on('data', data => process.stderr.write(data))
    server.stdout.on('data', data => {
      process.stdout.write(data)
      const url = data.toString().match(/Local:\s+(http:\/\/localhost:\d+\/)/)?.[1]
      if (url) { clearTimeout(timer); resolve(url) }
    })
  })
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH })
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const output = new URL('../.figma-ref/actual/', import.meta.url)
  await mkdir(output, { recursive: true })
  let signedIn = true
  let csrfCalls = 0
  let signOutCalls = 0
  await page.route('**/api/v1/**', async route => {
    const url = new URL(route.request().url())
    if (url.pathname === '/api/v1/profiles/me') {
      await route.fulfill({ status: signedIn ? 200 : 401, json: signedIn ? { holderId: 'fixture', firstName: 'Elena', lastName: 'Morales', countryCode: null, roles: ['ADMINISTRATOR'] } : {title:'Unauthorized',detail:'Unauthorized'} })
    } else if (url.pathname === '/api/v1/authentication/csrf') {
      csrfCalls++
      await route.fulfill({ json: {headerName:'X-XSRF-TOKEN',token:'smoke-csrf'} })
    } else if (url.pathname === '/api/v1/authentication/sign-out') {
      expect(route.request().headers()['x-xsrf-token']).toBe('smoke-csrf')
      signOutCalls++
      signedIn = false
      await route.fulfill({status:204})
    } else await route.fulfill({status:404})
  })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const response = await page.goto(base + 'applications')
  expect(response.status()).toBe(200)
  await expect(page.getByRole('heading', {name:'Aplicaciones',exact:true})).toBeVisible()
  await expect(page.getByText('Elena Morales')).toBeVisible()
  await expect(page.getByRole('link', {name:'Aplicaciones',exact:true})).toHaveAttribute('aria-current','page')
  await page.evaluate(() => document.fonts.ready)
  expect(await page.locator('header').first().evaluate(element => element.getBoundingClientRect().height)).toBe(74)
  expect(await page.locator('main > div').evaluate(element => element.getBoundingClientRect().width)).toBe(1232)
  expect(await page.getByText('El módulo de aplicaciones se implementará en la siguiente entrega.').evaluate(element => element.getBoundingClientRect().width)).toBeGreaterThan(400)
  await page.screenshot({path:fileURLToPath(new URL('T1-AppShell.png',output)),fullPage:true})
  await page.getByRole('button',{name:'Menú de perfil'}).click()
  await expect(page.getByRole('button',{name:'Mi perfil',exact:true})).toBeVisible()
  await page.screenshot({path:fileURLToPath(new URL('T1-ProfileMenu.png',output)),fullPage:true})
  await page.getByRole('button',{name:'Mi perfil',exact:true}).click()
  await expect(page).toHaveURL(base + 'profile')
  await page.getByRole('button',{name:'Menú de perfil'}).click()
  await page.getByRole('button',{name:'Cerrar sesión'}).click()
  await expect(page).toHaveURL(base + 'login')
  await expect(page.getByText('Sesión cerrada')).toBeVisible()
  expect(csrfCalls).toBe(1)
  expect(signOutCalls).toBe(1)
  await page.goto(base + 'applications')
  await expect(page).toHaveURL(/\/login\?redirect=/)
  expect(errors).toEqual([])
  console.log('Smoke passed: HTTP 200; authenticated shell, profile menu/navigation, CSRF sign-out, toast and anonymous redirect; 0 browser errors; 2 screenshots.')
} finally {
  await browser?.close()
  if (server.pid && server.exitCode === null) {
    const stopped = new Promise(resolve => server.once('exit', resolve))
    process.kill(-server.pid, 'SIGTERM')
    await stopped
    console.log('Vite stopped.')
  }
}
