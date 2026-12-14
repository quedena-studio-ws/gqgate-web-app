/// <reference types="node" />
// @vitest-environment node
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'

it('declares all three existing public application icons', () => {
  const html = readFileSync(resolve('index.html'), 'utf8')
  for (const [rel, href] of [['icon', '/favicon.svg'], ['icon', '/favicon-32.png'], ['apple-touch-icon', '/apple-touch-icon.png']]) {
    const links = html.match(/<link\b[^>]*>/g) ?? []
    expect(links.some(link => link.includes('rel="' + rel + '"') && link.includes('href="' + href + '"'))).toBe(true)
    expect(existsSync(resolve('public', href!.slice(1)))).toBe(true)
  }
})
it('deploys matching security headers allowing only required production sources', () => {
  const vercel = JSON.parse(readFileSync(resolve('vercel.json'), 'utf8')) as { headers: { source: string; headers: { key: string; value: string }[] }[] }
  const caddy = readFileSync(resolve('Caddyfile'), 'utf8')
  const headers = vercel.headers.find(rule => rule.source === '/(.*)')!.headers
  for (const [key, value] of [['X-Content-Type-Options', 'nosniff'], ['Referrer-Policy', 'no-referrer']]) {
    expect(headers).toContainEqual({ key, value })
    expect(caddy).toContain(key + ' "' + value + '"')
  }
  const csp = headers.find(header => header.key === 'Content-Security-Policy')!.value
  expect(caddy).toContain('Content-Security-Policy "' + csp + '"')
  for (const rule of ["script-src 'self'", "connect-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com", "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'"]) expect(csp).toContain(rule)
})
it('retains restrictive defaults, forms and scripts without eval or inline script exceptions', () => {
  const vercel = JSON.parse(readFileSync(resolve('vercel.json'), 'utf8')) as { headers: { source: string; headers: { key: string; value: string }[] }[] }
  const caddy = readFileSync(resolve('Caddyfile'), 'utf8')
  const policies = [
    vercel.headers.find(rule => rule.source === '/(.*)')!.headers.find(header => header.key === 'Content-Security-Policy')!.value,
    /Content-Security-Policy "([^"]+)"/.exec(caddy)![1]!,
  ]
  for (const policy of policies) {
    const directives = Object.fromEntries(policy.split(';').map(directive => directive.trim().split(/\s+/)).filter(([name]) => name).map(([name, ...sources]) => [name, sources]))
    expect(directives['default-src']).toEqual(["'self'"])
    expect(directives['form-action']).toEqual(["'self'"])
    expect(directives['script-src']).toEqual(["'self'"])
    expect(policy).not.toContain("'unsafe-eval'")
    expect(directives['script-src']).not.toContain("'unsafe-inline'")
  }
})
