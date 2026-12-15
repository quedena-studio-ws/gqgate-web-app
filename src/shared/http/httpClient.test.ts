import { beforeEach, describe, expect, it } from 'vitest'
import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import { httpClient, resetCsrf } from './httpClient'

let calls: InternalAxiosRequestConfig[] = []
beforeEach(() => {
 resetCsrf()
 calls = []
 httpClient.defaults.adapter = async config => {
   calls.push(config)
   return { data: config.url === '/authentication/csrf' ? { headerName: 'X-XSRF-TOKEN', token: 'csrf-' + calls.length } : {}, status: 200, statusText: 'OK', headers: new AxiosHeaders(), config }
 }
})
describe('cookie HTTP client', () => {
 it('preserves the same-origin base URL and credential cookie transport', () => {
  expect(httpClient.defaults.baseURL).toBe('/api/v1')
  expect(httpClient.defaults.withCredentials).toBe(true)
 })
 it.each(['get','head','options'] as const)('never fetches or attaches CSRF on %s', async method => {
  await httpClient.request({ url: '/safe', method })
  expect(calls).toHaveLength(1)
  expect(calls[0]?.headers.get('X-XSRF-TOKEN')).toBeUndefined()
 })
 it.each(['post','put','patch','delete'] as const)('attaches the returned header on %s', async method => {
  await httpClient.request({ url: '/unsafe', method })
  expect(calls.map(c => c.url)).toEqual(['/authentication/csrf','/unsafe'])
  expect(calls[1]?.headers.get('X-XSRF-TOKEN')).toBe('csrf-1')
 })
 it('shares one lazy fetch across concurrent requests; reset forces refetch', async () => {
  await Promise.all([httpClient.post('/one'), httpClient.delete('/two')])
  expect(calls.filter(c=>c.url === '/authentication/csrf')).toHaveLength(1)
  await httpClient.get('/safe')
  expect(calls.at(-1)?.headers.get('X-XSRF-TOKEN')).toBeUndefined()
  resetCsrf()
  await httpClient.patch('/three')
  expect(calls.filter(c=>c.url === '/authentication/csrf')).toHaveLength(2)
  expect(calls.at(-1)?.headers.get('X-XSRF-TOKEN')).toBe('csrf-5')
 })
 it('maps ProblemDetail including field errors', async () => {
  httpClient.defaults.adapter = async config => { throw new AxiosError('bad', 'ERR_BAD_REQUEST', config, undefined, {
   data: { title:'Validation failed', detail:'Invalid name', fieldErrors: { name:'Required' } }, status:400, statusText:'Bad Request', config, headers:new AxiosHeaders(),
  }) }
  await expect(httpClient.get('/bad')).rejects.toEqual({status:400,title:'Validation failed',detail:'Invalid name',fieldErrors:{name:'Required'}})
 })
 it('maps a network failure without leaking transport objects', async () => {
  httpClient.defaults.adapter = async () => { throw new AxiosError('Network Error') }
  await expect(httpClient.get('/offline')).rejects.toEqual({status:0,title:'Network error',detail:'Network Error'})
 })
 it('retries CSRF fetching after failure and sends no rejected mutation', async () => {
  const adapter = httpClient.defaults.adapter
  httpClient.defaults.adapter = async () => { throw new AxiosError('Network Error') }
  await expect(httpClient.post('/rejected')).rejects.toMatchObject({status:0})
  expect(calls).toEqual([])
  httpClient.defaults.adapter = adapter
  await httpClient.post('/accepted')
  expect(calls.map(c=>c.url)).toEqual(['/authentication/csrf','/accepted'])
 })
})

it('maps ProblemDetail errors objects to field errors', async () => {
  const { toApiError: map } = await import('./httpClient')
  const axios = (await import('axios')).default
  const error = new axios.AxiosError('Bad', 'ERR', undefined, undefined, { status: 400, data: { title: 'Bad Request', detail: 'Invalid action fields', errors: { name: 'Ya existe' } }, statusText: '', headers: {}, config: {} as never })
  expect(map(error)).toEqual({ status: 400, title: 'Bad Request', detail: 'Invalid action fields', fieldErrors: { name: 'Ya existe' } })
})
