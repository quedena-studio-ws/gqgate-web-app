import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { applicationsService } from '../services/applicationsService'
import ApplicationConnectionView from './ApplicationConnectionView.vue'
import ApplicationFormView from './ApplicationFormView.vue'
import GToast from '@/shared/components/GToast.vue'
import { createToastPlugin } from '@/shared/composables/useToast'
import type { ApplicationResource, GeneratedToken } from '../types/Application'

vi.mock('../services/applicationsService', () => ({ applicationsService: { get: vi.fn(), register: vi.fn(), generateToken: vi.fn(), check: vi.fn(), setAdministration: vi.fn() } }))
const app: ApplicationResource = { id: 'app', code: 'payroll', name: 'Payroll', baseUrl: 'https://example.com', connectorType: 'STANDARD', readTimeout: 'PT3S', writeTimeout: 'PT5S', status: 'ENABLED', verified: false, lastCheck: null, tokenConfigured: false, tokenGeneratedAt: null }
const generated: GeneratedToken = { tokenSha256: 'a'.repeat(64), environmentVariable: 'CUSTOM_TOKEN_SHA256', generatedAt: '2026-12-01T17:42:00Z', application: { ...app, tokenConfigured: true, tokenGeneratedAt: '2026-12-01T17:42:00Z' } }
beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(applicationsService.get).mockResolvedValue(app)
  vi.mocked(applicationsService.generateToken).mockResolvedValue(generated)
})
async function mount(path = '/applications/app') {
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/applications', name: 'applications', component: { template: '<p>Applications</p>' } },
    { path: '/applications/new', name: 'application-new', component: ApplicationFormView },
    { path: '/applications/:applicationId', name: 'application-connection', component: ApplicationConnectionView },
  ] })
  await router.push(path)
  await router.isReady()
  const result = render({ components: { RouterView, GToast }, template: '<RouterView /><GToast />' }, { global: { plugins: [router, createToastPlugin()] } })
  await waitFor(() => expect(screen.queryByText('Cargando conexión…')).toBeNull())
  return { ...result, router }
}
it('renders pending status, no replace action, and one disabled generation request', async () => {
  let finish!: (value: GeneratedToken) => void
  vi.mocked(applicationsService.generateToken).mockReturnValue(new Promise(resolve => { finish = resolve }))
  await mount()
  expect(screen.getByText('Token pendiente')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Comprobar conexión' })).toBeDisabled()
  expect(screen.getByText('Pendiente')).toBeInTheDocument()
  const card = screen.getByRole('region', { name: 'Token de integración' })
  expect(card.querySelector('header')).toHaveClass('border-b', 'border-border-subtle')
  const field = within(card).getByText('Sin token generado').parentElement!
  expect(field).toHaveClass('border', 'border-border-outline')
  expect(within(field).getByText('key')).toBeInTheDocument()
  expect(field).not.toContainElement(screen.getByRole('button', { name: 'Generar token' }))
  const header = screen.getByRole('heading', { name: app.name }).closest('header')!
  expect(header).toHaveTextContent('Token pendiente')
  expect(header).toHaveTextContent('Sin comprobar')
  expect(screen.queryByText('Aún sin comprobar')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Regenerar token' })).toBeNull()
  expect(screen.queryByText('Reemplazar credencial')).toBeNull()
  const button = screen.getByRole('button', { name: 'Generar token' })
  await fireEvent.click(button)
  expect(screen.getByText('Generando token')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Generando' })).toBeDisabled()
  await fireEvent.click(button)
  expect(applicationsService.generateToken).toHaveBeenCalledTimes(1)
  finish(generated)
  await screen.findByText('Token generado')
})
it('auto-opens the one-time hash, shows instructions and copies only the hash', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  const { router } = await mount()
  await fireEvent.click(screen.getByRole('button', { name: 'Generar token' }))
  const toggle = await screen.findByRole('button', { name: 'Hash para la aplicación' })
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('textbox', { name: 'Token de integración' })).toHaveValue('•'.repeat(32))
  const hash = screen.getByRole('textbox', { name: 'Hash SHA-256 del token' })
  expect(hash).toHaveValue(generated.tokenSha256)
  expect(hash).toHaveAttribute('readonly')
  const info = screen.getByRole('button', { name: 'Información del hash' })
  expect(info).not.toHaveAttribute('title')
  expect(info).toHaveAccessibleDescription('Crea en Payroll la variable de entorno CUSTOM_TOKEN_SHA256 y pega este hash como valor. Luego reinicia la aplicación y usa Comprobar conexión.')
  expect(toggle).toHaveClass('gap-2')
  expect(toggle).not.toHaveClass('justify-between')
  const header = screen.getByRole('heading', { name: app.name }).closest('header')!
  expect(header).toHaveTextContent('Token generadoSin comprobar')
  expect(within(header).getByText('Token generado').querySelector('span')).toHaveClass('bg-info-base')
  const field = screen.getByRole('textbox', { name: 'Token de integración' })
  expect(field.parentElement).toHaveTextContent('key')
  expect(field).toHaveAccessibleName('Token de integración')
  expect(within(screen.getByRole('region', { name: 'Token de integración' })).queryByText('Token de integración', { selector: 'label' })).toBeNull()
  expect(screen.getByText('Copia el hash ahora. Por seguridad no se vuelve a mostrar; si lo pierdes, tendrás que regenerar el token.')).toBeInTheDocument()
  expect(await screen.findByText('Copia el hash y configúralo en Payroll.')).toBeInTheDocument()
  await fireEvent.click(screen.getByRole('button', { name: 'Copiar' }))
  expect(writeText).toHaveBeenCalledExactlyOnceWith(generated.tokenSha256)
  expect(await screen.findByRole('button', { name: 'Copiado' })).toBeInTheDocument()
  await fireEvent.click(toggle)
  expect(screen.queryByRole('textbox', { name: 'Hash SHA-256 del token' })).toBeNull()
  await router.push('/applications')
  vi.mocked(applicationsService.get).mockResolvedValue(generated.application)
  await router.push('/applications/app')
  expect(screen.queryByRole('button', { name: 'Hash para la aplicación' })).toBeNull()
  expect(screen.queryByDisplayValue(generated.tokenSha256)).toBeNull()
})
it.each(['unavailable', 'rejected'])('keeps the hash selectable with manual-copy feedback: %s', async outcome => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: outcome === 'unavailable' ? undefined : { writeText: vi.fn().mockRejectedValue(new Error('Denied')) } })
  await mount()
  await fireEvent.click(screen.getByRole('button', { name: 'Generar token' }))
  await fireEvent.click(await screen.findByRole('button', { name: 'Copiar' }))
  expect(await screen.findByText('Copia el hash manualmente')).toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: 'Hash SHA-256 del token' })).toHaveValue(generated.tokenSha256)
})
it('renders configured visits without any hash recovery control', async () => {
  vi.mocked(applicationsService.get).mockResolvedValue(generated.application)
  await mount()
  expect(screen.getByText('Configurado')).toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: 'Token de integración' })).toHaveValue('•'.repeat(32))
  expect(screen.getByText(/^Generado el \d{2}\/\d{2}\/\d{4} a las \d{2}:\d{2}\. GQ Gate lo guarda cifrado y no lo muestra\.$/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Hash para la aplicación' })).toBeNull()
  expect(screen.queryByText('Mostrar hash')).toBeNull()
  expect(screen.queryByRole('textbox', { name: 'Hash SHA-256 del token' })).toBeNull()
})
it('gates connected regeneration on the exact application code and displays the danger warning', async () => {
  vi.mocked(applicationsService.get).mockResolvedValue({ ...generated.application, verified: true, lastCheck: { status: 'SATISFACTORY', reason: null, checkedAt: generated.generatedAt, roleCardinality: 'MULTIPLE' } })
  await mount()
  await fireEvent.click(screen.getByRole('button', { name: 'Regenerar token' }))
  const dialog = screen.getByRole('dialog', { name: '¿Regenerar el token de Payroll?' })
  expect(within(dialog).getByText('Payroll está conectada con el token actual. Al regenerarlo, el token actual deja de servir de inmediato: GQ Gate no podrá consultar usuarios ni cambiar roles hasta que pegues el nuevo hash en GQGATE_TOKEN_SHA256 y reinicies Payroll. Los cambios de roles en curso pueden quedar sin confirmar.')).toBeInTheDocument()
  const input = within(dialog).getByLabelText('Escribe payroll para confirmar')
  expect(input).not.toHaveClass('mt-6')
  expect(input).not.toHaveClass('text-mono-m')
  expect(input).toHaveClass('text-body-l')
  expect(input.parentElement?.parentElement).toHaveClass('mt-6', 'text-text-primary')
  const confirm = within(dialog).getByRole('button', { name: 'Regenerar token' })
  expect(confirm).toBeDisabled()
  await fireEvent.update(within(dialog).getByLabelText('Escribe payroll para confirmar'), 'Payroll')
  expect(confirm).toBeDisabled()
  expect(applicationsService.generateToken).not.toHaveBeenCalled()
  await fireEvent.update(within(dialog).getByLabelText('Escribe payroll para confirmar'), 'payroll')
  expect(confirm).toBeEnabled()
  await fireEvent.click(confirm)
  expect(await screen.findByRole('button', { name: 'Hash para la aplicación' })).toHaveAttribute('aria-expanded', 'true')
  expect(screen.queryByRole('dialog')).toBeNull()
})
it('warns unverified applications without asking for a confirmation code', async () => {
  vi.mocked(applicationsService.get).mockResolvedValue(generated.application)
  await mount()
  await fireEvent.click(screen.getByRole('button', { name: 'Regenerar token' }))
  const dialog = screen.getByRole('dialog')
  expect(within(dialog).getByText('Payroll aún no comprobó la conexión con el token actual. Si ya pegaste su hash en la aplicación, tendrás que reemplazarlo por el nuevo.')).toBeInTheDocument()
  expect(within(dialog).queryByRole('textbox')).toBeNull()
  expect(within(dialog).getByRole('button', { name: 'Regenerar token' })).toBeEnabled()
})
it('registers through the real form with no credential field or payload and updated copy', async () => {
  vi.mocked(applicationsService.register).mockResolvedValue(app)
  await mount('/applications/new')
  expect(screen.queryByLabelText('Credencial')).toBeNull()
  expect(screen.getByText('Al registrar, la aplicación queda con el token pendiente: lo generas en su pantalla de conexión. No se crean usuarios, roles ni asignaciones en la aplicación.')).toBeInTheDocument()
  expect(screen.getByLabelText('Espera de lectura en ms (opcional)')).toBeInTheDocument()
  expect(screen.getByLabelText('Espera de cambios en ms (opcional)')).toBeInTheDocument()
  await fireEvent.update(screen.getByLabelText('Código'), app.code)
  await fireEvent.update(screen.getByLabelText('Nombre'), app.name)
  await fireEvent.update(screen.getByLabelText('Dirección base'), app.baseUrl)
  await fireEvent.click(screen.getByRole('button', { name: 'Registrar aplicación' }))
  expect(await screen.findByText('Aplicación registrada')).toBeInTheDocument()
  expect(applicationsService.register).toHaveBeenCalledExactlyOnceWith({ code: app.code, name: app.name, baseUrl: app.baseUrl, connectorType: 'STANDARD' })
  expect(screen.queryByText(/credencial cifrada/)).toBeNull()
})
it('renders comma-separated check evidence in both the header and details', async () => {
  vi.mocked(applicationsService.get).mockResolvedValue({ ...generated.application, verified: true, lastCheck: { status: 'SATISFACTORY', reason: null, checkedAt: new Date(2026, 11, 13, 18, 5).toISOString(), roleCardinality: 'MULTIPLE' } })
  await mount()
  expect(screen.getByText('Última comprobación 13/12 18:05, correcta')).toBeInTheDocument()
  expect(screen.getByText('13/12/2026 18:05, correcta')).toBeInTheDocument()
})
it('explains unauthorized checks using token terminology', async () => {
  const rejected = { ...generated.application, verified: false, lastCheck: { status: 'FAILED' as const, reason: 'Connection check failed: UNAUTHORIZED', checkedAt: generated.generatedAt, roleCardinality: null } }
  vi.mocked(applicationsService.get).mockResolvedValue(rejected)
  vi.mocked(applicationsService.check).mockResolvedValue(rejected)
  await mount()
  await fireEvent.click(screen.getByRole('button', { name: 'Comprobar conexión' }))
  expect(await screen.findByText('Motivo: la aplicación rechazó el token.')).toBeInTheDocument()
})
