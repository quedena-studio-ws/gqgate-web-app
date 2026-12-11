# Assignments (T4)

Implements S5–S8 and S12 for D01–D06, E01–E13 and F01–F05. Views use local composables; only `assignmentsService` performs HTTP reads/writes, including the outbound application-header read. Resources mirror the backend REST records. The shared session provides a display name only when the operation actor matches the authenticated profile; other actors retain their backend identifier.

## Routes and behavior

- `application-users`: `/applications/:applicationId/users`; 300 ms debounced query, eight users per page, accessible previous/next pagination, explicit empty/error states. Requests are generation-guarded; failures discard old users. Header data is independent of directory availability.
- `application-roles`: `/applications/:applicationId/roles`; read-only roles and informative permissions.
- `user-assignments`: `/applications/:applicationId/users/:userId`; reads current roles and the offered catalog, then confirms assignment/removal. Already assigned roles are excluded from the available-role picker. No implicit replacement or automatic removal occurs for SINGLE applications.
- `access-change`: `/access-changes/:changeId`; original operation status and later verification remain separate. Only PREPARED/UNCERTAIN operations can be reconciled. Reconciliation POSTs only to `/access-changes/{id}/reconciliations`, never to the creation endpoint.

Confirmation creates one `crypto.randomUUID()` idempotency key and freezes its payload. Explicit transport retries reuse both. A new user intent gets a fresh key; in-flight clicks cannot send duplicate requests. HTTP 200 replay shows existing tracking without a new success toast. Only CONFIRMED responses announce success and trigger an authoritative remote-role refresh. Failed refreshes show unavailable roles, not a fabricated empty list. HTTP 409/422 and REJECTED responses preserve the current list and expose backend reasons. PREPARED/UNCERTAIN link to the operation. The role-removal disclaimer never promises immediate revocation of active sessions.

## Backend gaps

- D06: `/applications/{id}/users` accepts query/page/size, not a role filter. The product selector is disabled with “Filtrar por rol aún no está disponible”. No page-local approximation or N+1 filtering is performed. `RoleSelector.vue` is ready for an eventual supported filter; the isolated D06 design fixture mounts this real component without enabling product behavior.
- Directory resources contain no role counts. D01/D05 omit those badges rather than fetch every user's roles or invent counts.
- There is no user-detail endpoint: the module's service searches the remote directory by exact identifier and pages the response. If unresolved, the view displays the identifier rather than invent a name/email.
- AccessChangeResource has createdAt/updatedAt, but no distinct sentAt or status-event timestamps. The timeline omits an unprovided sending time, and detail labels creation as “Registrada”, not “Enviada”.
- Reconciliation returns verification/observedAt but no observed role list. F02/F03 do not fabricate the frame's “Estado observado” roles.
- A 409 ProblemDetail supplies no existing operation identifier or key lookup endpoint. Known tracking is retained; an unknown conflicting operation is not guessed. The 200 replay path always uses the returned operation.
- Actor display names are unavailable except for the matching session profile. Backend UUIDs/identifiers and exact reason strings are not replaced with fixture-only names.

## Verification and fidelity

Run `npm run test -- src/modules/assignments`, then the authorized lint/type-check/test/build commands. `node scripts/fidelity-assignments.mjs` starts and closes its own Vite server on 127.0.0.1:5184 and uses Playwright with mocked `/api/v1/**` responses. No live backend or dependency installation is required. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` overrides the documented local Chromium fallback.

The script produces 24 D/E/F screenshots, three isolated toast screenshots, 24 side-by-side comparisons and `report.json` under `.figma-ref/actual-assignments/`. Frames use their reference heights and width 1280. The D06 fixture is explicitly design-only; E02/E03/E12 and toast frames use screenshot-only backdrop/isolation styling to match isolated Figma frames. Fixtures never change product filtering, mutation or reconciliation behavior. E11 deliberately mocks a server conflict after a successful operation; normal new intents still use fresh keys. Pixel differences are diagnostics, not an asserted fidelity pass.

Remaining visual differences: backend-driven omissions above; E12 excludes current roles, unlike the reference's full catalog; real disabled buttons and fresh-intent validation replace some enabled reference controls; dynamic operation/reason text and line wraps differ; F05 retains the useful reconciliation action rather than only an audit return link. Shared components also differ in back-link inset, context action vertical alignment, modal control spacing, notice icon/line-height/color and toast details. `TopNav.vue` does not mark Applications active for sibling top-level assignments routes. These shared surfaces were not edited; T1 owns any correction. Inter/JetBrains Mono/Material Symbols loaded families are recorded per screenshot for reproducibility.

Live gqgate-api / GQ Wallet end-to-end integration remains T7's responsibility; this slice's Playwright proof is mocked, not live-integration evidence.
