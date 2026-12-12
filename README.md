# GQ Gate

Vue 3 + TypeScript SPA for the GQ Gate administration API. Node **24+** and npm are required.

## Setup

```sh
npm ci
npm run dev
```

Vite serves the SPA at http://localhost:5173. Run the backend on port 8080.
The four module screens are intentionally placeholders in this foundation; login
forms and feature workflows arrive in their respective modules. Protected routes
require a real session cookie, or the mocked browser smoke described below.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite development server and same-origin API proxy |
| `npm run type-check` | Strict application, test and tooling TypeScript checks |
| `npm run lint` | ESLint flat configuration, Vue/TypeScript, Prettier-compatible rules |
| `npm run format` | Prettier for source, scripts, root config and README |
| `npm run test` | Deterministic Vitest suite, jsdom + Vue Testing Library |
| `npm run test:watch` | Interactive tests |
| `npm run build` | Type-check and production bundle in `.figma-ref/build/` |
| `npm run preview` | Serve the production bundle |
| `npm run screenshots` | Capture the configured routes with Playwright |
| `node scripts/smoke.mjs` | Start `npm run dev`, exercise the shell using API fixtures, capture two PNGs and stop Vite |

Build output is kept in the ignored reference directory so generated assets do
not pollute source or the task's bounded edit surfaces. Deploy the contents of
`.figma-ref/build` with SPA history fallback to `index.html` and a same-origin
`/api` reverse proxy. Builds do not delete prior artifacts.

## Environment

Set these variables through your shell or a local, uncommitted `.env.local`:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api/v1` | Browser-visible API base URL |
| `VITE_API_PROXY_TARGET` | `http://localhost:8080` | Development proxy target for `/api` |
| `BASE_URL` | `http://localhost:5173` | Screenshot server URL (Node only) |
| `E2E_EMAIL`, `E2E_PASSWORD` | unset | Optional screenshot login (Node only; never bundle credentials) |
| `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` | bundled revision | Optional existing Chromium executable (Node only) |

The template values are:

```dotenv
VITE_API_BASE_URL=/api/v1
VITE_API_PROXY_TARGET=http://localhost:8080
```

Keep the relative API URL in development: the proxy avoids CORS restrictions on
headers such as `Idempotency-Key`. Never store a JWT in browser storage or manually
construct an Authorization header. Session cookies are httpOnly.

## Architecture

MVVM follows `qs-vue-frontend`:

- `src/modules/<bc>/views,components`: presentation; never import services.
- `composables/use*.ts`: ViewModels, reactive data/loading/error and actions.
- `services/*Service.ts` + `types/`: Vue-free Model, backend Resource mirrors.
- Cross-module reads/writes go through the consumer's own service. Global session
  state is the intentional Pinia exception in `src/stores/session.ts`.
- `src/shared/http/httpClient.ts`: one credentialed Axios instance; a lazy,
  concurrent-safe CSRF fetch on unsafe methods, and typed `ApiError` rejection.
  Call `resetCsrf()` after sign-in/out. The session's `clear()` also resets it.
- `src/shared/router`: imports each module's `routes.ts`; all routes are protected
  unless `meta.public` is true. A missing session redirects to named `login`,
  preserving the original route in `query.redirect`.
- Session `load(force?)` reads `profilesService.getMe()`, caches success/401,
  exposes loading/error, shares concurrent loads, and permits retry after other
  failures. `clear()` discards stale loads. Set a profile and force reload after login.
- `src/shared/components`: typed, presentational Tailwind UI primitives. Pagination
  accepts/emits **zero-based** pages; displayed pages are one-based (empty: 0 of 0).
  Modals emit close/primary/secondary, close on scrim/Esc, trap Tab and restore focus.
  `GTabs` uses `v-model`; `GAppContextHeader` uses `v-model:tab` with
  `connection | users | roles`. Door cards emit `select`, and never fabricate counts.
- Toasts: install `createToastPlugin()` once per app and mount `GToast`; call
  `useToast().show(message, tone, description?)`. Tones: success/info/warning/danger.
  Toasts sit bottom-right and dismiss at 3000ms.

## Design system and fidelity

`src/assets/main.css` maps both Figma variable exports to Tailwind 4 `@theme`:
all semantic colors, spacing, radii, typography and three shadows. Use
`text-display`, `text-headline-l`, `text-headline`, `text-headline-m`,
`text-body-l`, `text-body-m`, `text-body-m-bold`, `text-label-l/m/s`,
`text-mono-m`, `text-mono-display`; label-s is uppercase and mono styles set
JetBrains Mono. The symbols font is rendered by `GIcon`.

**Fonts:** Inter, JetBrains Mono and Material Symbols Rounded load via Google Fonts
links in `index.html` (network access required; system fallbacks apply offline).
The brand mark in `public/brand-mark.svg` is the 24px SVG exported from Figma node
10:97; the adjacent wordmark is live Inter text as in the reference.

AppShell uses the reference 74px top bar, 1232px content width at 1280px viewport,
24px horizontal / 32px top / 64px bottom padding. The kit uses the reference tokens
and Spanish copy. Native selects are intentionally accessible platform controls,
not the custom searchable country selector assigned to the profile module.
Module placeholders are not full Figma screen implementations; no application
counts, user counts or last-check values are invented.

## Screenshots

Install a Playwright Chromium browser if not already cached:
`npx playwright install chromium`. If only an older browser revision is cached, set
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its executable (also supported by the smoke).
Start the app and edit
`scripts/screens.json` (an array of `{name,path}`). Then run:

```sh
BASE_URL=http://localhost:5173 npm run screenshots
```

Captures are full-page, 1280×900 viewport, under `.figma-ref/actual/<name>.png`.
The script waits for fonts and rejects unexpected redirects instead of saving a
login screen under an authenticated screen's name. Optional environment login
uses the eventual IAM form's accessible labels `Correo electrónico`,
`Contraseña`, and `Iniciar sesión`; this requires the IAM module, not the
foundation placeholder. Keep credentials out of shell history and version control.

`node scripts/smoke.mjs` provides a credential-free foundation check with explicit
API fixtures (not backend integration evidence). Its T1-AppShell and T1-ProfileMenu
captures can be compared to B01/A03. Full live API integration and 64-screen visual
acceptance belong to the integration task, after feature modules replace placeholders.

## Deploy

`Dockerfile` builds the SPA and serves it with Caddy (`Caddyfile`), which also proxies `/api/*` to `gqgate-api`, so the browser stays same-origin with the API (session cookie and CSRF token). Runtime variables: `PORT` (set by the platform, default `8080`) and `API_UPSTREAM`, the private API address, for example `http://gqgate-api.railway.internal:8080`.

### Vercel

`vercel.json` builds with Vite into `dist`, rewrites `/api/*` to `https://gqgate-api.quedena.studio/api/*` so the browser stays same-origin with the session cookie and CSRF token, and falls back to `index.html` for client routes. No environment variable is required (`VITE_API_BASE_URL` keeps its `/api/v1` default). On `gqgate-api`, set `CORS_ALLOWED_ORIGIN` to the web origin (for example `https://gqgate.quedena.studio`), because the rewrite forwards the browser `Origin` header.
