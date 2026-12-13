# Applications: integration token generation in the GQ Gate UI

Replace the manual terminal token/hash workflow with server-side generation from the application screen. Branch `feature/gqgate-applications-credential-generation` (from `develop`) in `gqgate-api` and `gqgate-web-app`.
Skill changes follow `dbs-framework`. Implementation (T4-T6) starts only after the Figma mockup (T3) is approved.

## Specs

- S1 Generation: "agrago una aplicacion (como es app nueva no tiene token) > (como token vacio) boton generar token > se genera token (ya se setea para esa app) con el hash de ello con un botón de copy (tradicional que se usa en otras apps) que permite copiar el hash directo y botón info (i) explicando de forma breve que debe copiarlo en una variable de entorno llamada \"...\" y debe pegar el hash como valor."
- S2 Layout: "botón de generación (clic) > se abre el textbox que ya se ve, pero con el token seteado y debajo con simbolo flechita abajo que sea tipo toggle con linea de separación debajo del textbox del token, donde en primera vez que se genere automático se abra para abajo y muestre el hash listo para copiar, posteriormente si se vuelve a ingresar a la pantalla ya solo se muestre el textbox del token (a menos que se requiera volver a generar el token)."
- S3 Regeneration: "regerenación de token + su hash (dar advertencia de consecuencias a tomar en cuenta antes de regenerar el token e caso ya se haya establecido en una app o no)."
- S4 Manual entry: "quitarlo" (remove manual token entry).
- S5 Double click: "sí, doble clic y deshabilitar el boton mientras genera."
- S6 Zero-downtime rotation: "ok, que siga asi sin hacer falta, queda para más adelante." (out of scope)
- S7 Skills: "cualquier modifivacion a skill, con dbs-framework."
- S8 backlog-to-ui: "tomar en cuenta una lista de caracter que no se usen en diseño como: \"·\", dejarlo como tabla o lista como creas conveniente para de igual forma posteriormente si veo algo ir agregandolo y que cualquier diseño del logo sea basándose en nuestro brand identify, que nazca de nuestro logo así como se creó de GQGate (ver RECURSOS para brand identity) y agregar componentes adicionales para pues tratar de mantener un estándar y establecer una identidad entre todos los productos de Quedena Studio, que sea o se cree bajo esa identidad si se pide de forma explícita o que se pregunte, sino basarse en quizás una marca o referencia que uno mismo se dará, así como funciona el flujo actual que ya tiene ahora"
- S9 qs-vue-frontend: "quiero que tomes como regla incluir el icono en las aplicaciones, ya que por ejemplo ahora en la web-app [...] como puedes observar desde navegador no se puede observar."
- S10 Mockup: "realizar un design mockup en el figma (ver RECURSOS) con respecto a cómo se modificaría la pantalla para esta modificación y espera a aprobación."
- S11 Clipboard: "indicarme adicionalmente si lo que desarrollamos por el mismo que indicas que se usaría una CLIPBOARD API puede esto ser vulnerable."
- S12 DoD: "validacion de funcionamiento y no impacto unicamente para el feature/módulo en el cuál se está trabajando + validar 0 redundancias 0 incoherencias con respecto a las modifiaciones a las skills"

- S13 Security: "si buscamos se lo más seguros posibles, tomar la acción necesaria" (clipboard and token exposure).
- S14 Hash recovery: "NO HACER el \"Mostrar hash\", si se pierde, se tendrá que regenerar"
- S15 Existing screens: "corregir el caracter de las pantallas existentes" (middle dot).

## Contract (decided, binds T4 and T5)

- `POST /api/v1/applications` no longer accepts `credential` (unknown field -> 400 as today). A new application has no token.
- `ApplicationResource` adds `tokenConfigured` (boolean) and `tokenGeneratedAt` (ISO-8601 instant or null). It never carries the token or its hash.
- `POST /api/v1/applications/{id}/token` generates a new token server-side (`SecureRandom`, 32 bytes, base64url without padding), stores it encrypted with the existing cipher, replaces any previous token, and returns `201` with `GeneratedTokenResource { tokenSha256 (lowercase hex of SHA-256 over the token's UTF-8 bytes), environmentVariable: "GQGATE_TOKEN_SHA256", generatedAt, application: ApplicationResource }`. Headers `Cache-Control: no-store` and `Pragma: no-cache`. The hash is returned only in this response; no endpoint returns it again. Unknown id -> 404 ProblemDetail. Neither token nor hash is logged or stored in audit/outbox payloads.
- `PUT /api/v1/applications/{id}/credential` is removed. No pre-check read on generation (the integrated app cannot know the new hash yet).
- Connection check and enabling administration on an application without token -> 409 ProblemDetail ("Generate the integration token first.").
- Audit: generation emits an application event recorded in audit as token generated (first time) or token regenerated, with actor and application, without secrets.
- Web: copy uses `navigator.clipboard.writeText` with the hash only; when unavailable the hash stays selectable and the UI says "Copia el hash manualmente". The hash lives only in the view-model state of the screen that generated it and is cleared when leaving it.
- Web deploy (`vercel.json` and `Caddyfile`) sends security headers: `Content-Security-Policy` (self scripts, Google Fonts styles/fonts, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`.

## Tasks

- T1 [S7,S8,S12] backlog-to-ui: forbidden characters list + brand identity rule for logos and shared components. Route: inline. Done: ~/.agents/skills/backlog-to-ui (uncommitted in ~/.agents).
- T2 [S7,S9,S12] qs-vue-frontend: app icon (favicon) rule. Route: inline. Done: ~/.agents/skills/qs-vue-frontend (uncommitted in ~/.agents).
- T3 [S1-S5,S10] Figma proposal page in GQGate file; wait for approval. Route: inline. Built: page `gqgate_mockups_token_proposal` (110:539), H01-H09; components `TokenField` (109:603) and `Tooltip` (109:604) on `gqgate_design_system`. Approved (L8); moved into `gqgate_mockups` as H01-H09 and wired.
- T4 [S1,S3,S4,S5,S13,S14] API: server-side generation endpoint, credential optional at registration, remove manual credential input, migration, tests. Route: after T3 approval. Risk: items 2, 3.
- T5 [S1-S5,S9,S13,S14] Web: token field, hash toggle, copy, info, regenerate modal, remove manual paste, favicon. Route: after T3 approval.
- T7 [S15] Replace middle dots in existing Figma screens and design system. Route: inline. Done.
- T6 [S12] Verification of the applications module only (API + web tests, no impact elsewhere). Route: after T4-T5.

## Log

- L1 (original request): "CONTEXTO - entiendo que este proyecto de gqgate tengo que mediante un comando genero token y hash (del token) de forma manual, el token colocarlo en el gqgate y el hash en el env de la aplicación respectiva, lo que sucede es que hacer esto dependiendo de una generación en la terminal, me genera algo de inquietud. OBJETIVO - necesito evaluar sobre si es posible en la interfaz de gqgate exista un botón el cuál me permita generar este par de forma automática [...] TOMAR EN CUENTA - 1: generacion de token + su hash., 2: regerenación de token + su hash [...] INSTRUCCIONES - SOLO plantear la idea"
- L2 (proposal accepted with decisions): user answers 1 "no comprendo, que apps externas?", 2 "quitarlo", 3 "sí", 4 "explicame", 5 "queda para más adelante", 6 skills with dbs-framework; adds S8, S9; instructions: dbs-framework for skills, branch from develop, Figma mockup and wait for approval, clipboard vulnerability answer. DoD S12.
- L3 Decision: generation happens server-side (SecureRandom, 32 bytes); the token never reaches the browser; the UI shows token status, never its value. Env var name in integrated apps: `GQGATE_TOKEN_SHA256` (qsmonolithserv `references/gqgate-integration.md`).
- L4 Decision: registration no longer takes a credential; a new application stays "token pending" and the token is generated on its connection screen. Hash shown once (user's S2), pending confirmation of the on-demand recompute alternative.
- L5 Evidence: current `PUT /applications/{id}/credential` verifies the new credential with a read before saving; a generated token cannot pass that check until the integrated app has the new hash, so regeneration saves without a pre-check and the UI warns about it.
- L6 Evidence: requirements document `references/gqgate-requirements_specifications.md` not found on disk; specs come from the conversation only.
- L7 Evidence (T1-T3): backlog-to-ui adds product-language.md section 5 (forbidden characters, mirrored in audit-prototype.js FORBIDDEN_CHARS), brand-identity.md, examples/gqgate.md, Step 0 item 6, wireflow labels without middle dot; qs-vue-frontend adds rule 15 and overview.md "Ícono de la aplicación". Figma proposal audit: 0 middle dots in rendered text on the proposal page; prototype reactions not wired until approval.
- L8 (user): "ok, esos mockups sobre la pagina gqgate_mockups, no te pedí que me generes una página nueva, así que esa nueva eliminarla, posteriormente el tema de vulnerabilidad, si buscamos se lo más seguros posibles, tomar la acción necesaria, evaluar RemoteAdministrationClient.java si sirve de algo para que hagas el commit en todo caso y porque no se hizo, posteriormente NO HACER el \"Mostrar hash\", si se pierde, se tendrá que regenerar, y sí, corregir el caracter de las pantallas existentes."
- L9 Evidence: H01-H09 moved to `gqgate_mockups` (below existing rows), proposal page deleted, B03 inbound links now go to H01; audit-prototype on the page: 0 broken, 0 dead taps, 0 forbidden characters; 139 middle dots replaced (35 design system, 104 mockups) plus string variables primaryTitle/secondaryTitle. Obsolete after T5: B03, B04, C03, C11, T Credencial reemplazada (kept until the user decides).
- L10 Evidence: develop's uncommitted Javadoc (STANDARD contract) and MEMORY.md lines were valid documentation left uncommitted on develop; moved via stash and committed as b249109. The env example file (DB_NAME fix) is a harness-protected path and stays uncommitted on develop for the user.
- L11 T5 implementation evidence [S1-S5,S9,S13,S14]: registration no longer accepts manual credentials; the connection screen generates/regenerates against the binding POST contract, opens the one-time hash automatically, copies only the hash with selectable manual fallback, gates connected regeneration by exact code, and clears local hash state on route leave/unmount (including late responses). Existing favicon assets are linked, not regenerated. Caddy/Vercel send matching security headers; production entry points allow same-origin JS/CSS/API and the Google Fonts CSS/font hosts. CSP compatibility is documented source/configuration reasoning, not a deployed-browser test. API behavior is mocked; live integration and visual sign-off remain T6. No commit made.
- L12 T5 verification corrections [S1-S5,S12,S13-S15]: inspected approved H02/H04/H07/H08 images alongside the verifier captures. Corrected confirmation-label spacing/body typography, pending/generated header states, token-field icon/layout/divider, adjacent toggle chevron and custom-only tooltip. Added token generation/regeneration audit filters while preserving historical credential-event labels; unauthorized checks now say token. Removed middle dots from all src strings; assignments edits are text-only. RED captured before fixes; focused verification passed 95 tests, full suite 181 tests in 29 files, type-check/lint/build passed. Added CSP regression assertions without changing the CSP. No new browser captures or live API verification; no commit.
